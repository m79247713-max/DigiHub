package app.digihub

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Checkbox
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.text.input.PasswordVisualTransformation
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import kotlinx.coroutines.flow.MutableStateFlow

private data class PlannerTask(val id: String, val title: String, val completed: Boolean = false, val updatedAt: Long = System.currentTimeMillis())
private data class StudySession(val id: String, val subject: String, val seconds: Int, val endedAt: Long)

class MainActivity : ComponentActivity() {
    private val oauthCallback = MutableStateFlow<Uri?>(null)
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        oauthCallback.value = intent?.data
        setContent { DigiHubApp(this, oauthCallback) }
    }
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        oauthCallback.value = intent.data
    }
}

private fun formatDuration(totalSeconds: Int): String {
    val hours = totalSeconds / 3600
    val minutes = (totalSeconds % 3600) / 60
    val seconds = totalSeconds % 60
    return "%02d:%02d:%02d".format(hours, minutes, seconds)
}

@Composable
private fun DigiHubApp(context: Context, oauthCallback: MutableStateFlow<Uri?>) {
    val preferences = remember { context.getSharedPreferences("digihub_planner", Context.MODE_PRIVATE) }
    val tasks = remember {
        mutableStateListOf<PlannerTask>().apply {
            val saved = preferences.getString("tasks", "[]") ?: "[]"
            runCatching {
                val array = JSONArray(saved)
                for (index in 0 until array.length()) {
                    val item = array.getJSONObject(index)
                    add(PlannerTask(item.optString("id").ifBlank { java.util.UUID.randomUUID().toString() }, item.getString("title"), item.optBoolean("completed"), item.optLong("updatedAt", 0L)) )
                }
            }
        }
    }
    val sessions = remember {
        mutableStateListOf<StudySession>().apply {
            val saved = preferences.getString("study_sessions", "[]") ?: "[]"
            runCatching {
                val array = JSONArray(saved)
                for (index in 0 until array.length()) {
                    val item = array.getJSONObject(index)
                    add(StudySession(item.optString("id").ifBlank { java.util.UUID.randomUUID().toString() }, item.optString("subject", "مطالعه آزاد"), item.optInt("seconds"), item.optLong("endedAt")))
                }
            }
        }
    }
    var draft by remember { mutableStateOf("") }
    var subject by remember { mutableStateOf("") }
    var elapsed by remember { mutableStateOf(0) }
    var running by remember { mutableStateOf(false) }
    val authClient = remember { SupabaseRest(context) }
    val authScope = rememberCoroutineScope()
    var authEmail by remember { mutableStateOf("") }
    var authPassword by remember { mutableStateOf("") }
    var authName by remember { mutableStateOf("") }
    var authSession by remember { mutableStateOf<DigiHubSession?>(null) }
    var authMessage by remember { mutableStateOf("برای همگام‌سازی بین دستگاه‌ها وارد حساب شوید.") }
    var authBusy by remember { mutableStateOf(false) }
    val callbackUri by oauthCallback.collectAsState()
    LaunchedEffect(callbackUri) {
        val uri = callbackUri ?: return@LaunchedEffect
        if (uri.scheme != "app.digihub" || uri.host != "login-callback") return@LaunchedEffect
        oauthCallback.value = null
        authBusy = true
        runCatching { authClient.completeGoogleOAuth(uri) }
            .onSuccess { authSession = it; authMessage = "ورود با Google انجام شد؛ ${it.email}" }
            .onFailure { authMessage = it.message ?: "ورود با Google ناموفق بود." }
        authBusy = false
    }

    LaunchedEffect(Unit) {
        DigiHubSyncScheduler.schedule(context)
        runCatching { authClient.restoreSession() }
            .onSuccess { authSession = it; if (it != null) authMessage = "حساب متصل است؛ ${it.email}" }
            .onFailure { authMessage = it.message ?: "بررسی نشست ناموفق بود." }
    }

    fun persistTasks() {
        val array = JSONArray()
        tasks.forEach { task ->
            array.put(JSONObject().put("id", task.id).put("title", task.title).put("completed", task.completed).put("updatedAt", task.updatedAt))
        }
        preferences.edit().putString("tasks", array.toString()).apply()
    }

    fun persistSessions() {
        val array = JSONArray()
        sessions.forEach { session ->
            array.put(JSONObject().put("id", session.id).put("subject", session.subject).put("seconds", session.seconds).put("endedAt", session.endedAt))
        }
        preferences.edit().putString("study_sessions", array.toString()).apply()
    }

    var cloudSyncMessage by remember { mutableStateOf("داده‌ها فعلاً فقط روی همین دستگاه ذخیره می‌شوند.") }
    var cloudSyncBusy by remember { mutableStateOf(false) }

    LaunchedEffect(authSession?.userId) {
        val signedIn = authSession ?: return@LaunchedEffect
        DigiHubSyncScheduler.requestNow(context)
        cloudSyncBusy = true
        cloudSyncMessage = "در حال همگام‌سازی برنامه‌ریز و جلسات مطالعه…"
        runCatching {
            val localTasks = JSONArray().also { array -> tasks.forEach { t -> array.put(JSONObject().put("id", t.id).put("title", t.title).put("completed", t.completed).put("updatedAt", t.updatedAt)) } }
            val localSessions = JSONArray().also { array -> sessions.forEach { s -> array.put(JSONObject().put("id", s.id).put("subject", s.subject).put("seconds", s.seconds).put("endedAt", s.endedAt)) } }
            val deletedArray = JSONArray(preferences.getString("deleted_planner_ids", "[]") ?: "[]")
            val deletedIds = (0 until deletedArray.length()).map { deletedArray.getString(it) }
            authClient.syncPlannerAndSessions(signedIn, localTasks, localSessions, deletedIds)
        }.onSuccess { merged ->
            tasks.clear()
            val mergedTasks = merged.getJSONArray("tasks")
            for (i in 0 until mergedTasks.length()) {
                val item = mergedTasks.getJSONObject(i)
                tasks.add(PlannerTask(item.getString("id"), item.getString("title"), item.optBoolean("completed"), item.optLong("updatedAt", 0L)))
            }
            sessions.clear()
            val mergedSessions = merged.getJSONArray("sessions")
            for (i in 0 until mergedSessions.length()) {
                val item = mergedSessions.getJSONObject(i)
                sessions.add(StudySession(item.getString("id"), item.optString("subject", "مطالعه آزاد"), item.optInt("seconds"), item.optLong("endedAt")))
            }
            persistTasks()
            persistSessions()
            preferences.edit().remove("deleted_planner_ids").apply()
            cloudSyncMessage = "همگام‌سازی ابری برنامه‌ریز و جلسات مطالعه انجام شد."
        }.onFailure {
            cloudSyncMessage = "همگام‌سازی انجام نشد؛ داده‌های محلی حفظ شدند. ${it.message ?: ""}"
        }
        cloudSyncBusy = false
    }

    LaunchedEffect(running) {
        while (running) {
            delay(1000)
            elapsed += 1
        }
    }

    val today = LocalDate.now()
    val todaySeconds = sessions.filter {
        Instant.ofEpochMilli(it.endedAt).atZone(ZoneId.systemDefault()).toLocalDate() == today
    }.sumOf { it.seconds }

    MaterialTheme {
        Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
            Column(
                modifier = Modifier.fillMaxSize().padding(22.dp).verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Text("DigiHub", style = MaterialTheme.typography.headlineLarge)
                Text("حساب کاربری", style = MaterialTheme.typography.titleLarge)
                if (authSession == null) {
                    OutlinedButton(
                        enabled = !authBusy,
                        modifier = Modifier.fillMaxWidth(),
                        onClick = {
                            authBusy = true
                            runCatching {
                                context.startActivity(Intent(Intent.ACTION_VIEW, authClient.createGoogleOAuthUrl()))
                            }.onFailure {
                                authMessage = it.message ?: "شروع ورود با Google ناموفق بود."
                                authBusy = false
                            }
                        }
                    ) { Text(if (authBusy) "در انتظار ورود با Google…" else "ادامه با Google") }
                    OutlinedTextField(value = authName, onValueChange = { authName = it }, modifier = Modifier.fillMaxWidth(), label = { Text("نام نمایشی (برای ثبت‌نام)") }, singleLine = true)
                    OutlinedTextField(value = authEmail, onValueChange = { authEmail = it }, modifier = Modifier.fillMaxWidth(), label = { Text("ایمیل") }, singleLine = true)
                    OutlinedTextField(value = authPassword, onValueChange = { authPassword = it }, modifier = Modifier.fillMaxWidth(), label = { Text("گذرواژه") }, singleLine = true, visualTransformation = PasswordVisualTransformation())
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(enabled = !authBusy && authEmail.contains("@") && authPassword.length >= 8, onClick = {
                            authBusy = true
                            authScope.launch {
                                runCatching { authClient.signIn(authEmail, authPassword) }
                                    .onSuccess { authSession = it; authMessage = "ورود انجام شد؛ ${it.email}" }
                                    .onFailure { authMessage = it.message ?: "ورود ناموفق بود." }
                                authBusy = false
                            }
                        }) { Text(if (authBusy) "..." else "ورود") }
                        OutlinedButton(enabled = !authBusy && authEmail.contains("@") && authPassword.length >= 8, onClick = {
                            authBusy = true
                            authScope.launch {
                                runCatching { authClient.signUp(authEmail, authPassword, authName) }
                                    .onSuccess { authMessage = it; runCatching { authClient.restoreSession() }.onSuccess { authSession = it } }
                                    .onFailure { authMessage = it.message ?: "ثبت‌نام ناموفق بود." }
                                authBusy = false
                            }
                        }) { Text("ثبت‌نام") }
                    }
                } else {
                    Text("واردشده: ${authSession?.email}")
                    OutlinedButton(enabled = !authBusy, onClick = {
                        authBusy = true
                        authScope.launch { authClient.signOut(); authSession = null; authMessage = "از حساب خارج شدید."; authBusy = false }
                    }) { Text("خروج از حساب") }
                }
                Text(authMessage, style = MaterialTheme.typography.bodySmall)
                Text("میز مطالعه", style = MaterialTheme.typography.titleLarge)
                Text("زمان مطالعه امروز: ${formatDuration(todaySeconds)}")
                OutlinedTextField(
                    value = subject,
                    onValueChange = { subject = it },
                    modifier = Modifier.fillMaxWidth(),
                    label = { Text("درس یا موضوع مطالعه") },
                    singleLine = true
                )
                Text(
                    formatDuration(elapsed),
                    modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
                    style = MaterialTheme.typography.displayMedium
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = { running = !running }) {
                        Text(if (running) "مکث" else "شروع مطالعه")
                    }
                    Button(
                        enabled = elapsed > 0,
                        onClick = {
                            running = false
                            sessions.add(0, StudySession(java.util.UUID.randomUUID().toString(), subject.trim().ifEmpty { "مطالعه آزاد" }, elapsed, System.currentTimeMillis()))
                            while (sessions.size > 100) sessions.removeAt(sessions.lastIndex)
                            persistSessions()
                            elapsed = 0
                        }
                    ) { Text("پایان و ذخیره") }
                }
                Text("جلسه‌های اخیر", style = MaterialTheme.typography.titleMedium)
                if (sessions.isEmpty()) {
                    Text("هنوز جلسه‌ای ثبت نشده است.")
                } else {
                    sessions.take(5).forEach { session ->
                        Text("${session.subject}  •  ${formatDuration(session.seconds)}")
                    }
                }
                Spacer(Modifier.height(4.dp))
                AnalyticsPanel(sessions.map { Triple(it.subject, it.seconds, it.endedAt) })
                CalendarPlanner(context, authSession, authClient)
                StudyTools(context)
                PersonalQuestionBank(context)
                PracticeExam(context)
                BackupRestore(context)
                Text("برنامه‌ریز", style = MaterialTheme.typography.titleLarge)
                OutlinedTextField(
                    value = draft,
                    onValueChange = { draft = it },
                    modifier = Modifier.fillMaxWidth(),
                    label = { Text("کار جدید") },
                    singleLine = true
                )
                Button(
                    onClick = {
                        val title = draft.trim()
                        if (title.isNotEmpty()) {
                            tasks.add(PlannerTask(java.util.UUID.randomUUID().toString(), title))
                            draft = ""
                            persistTasks()
                        }
                    },
                    enabled = draft.isNotBlank()
                ) { Text("افزودن کار") }
                val completed = tasks.count { it.completed }
                Text("پیشرفت کارها: ${completed} از ${tasks.size}")
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    tasks.forEachIndexed { index, task ->
                        Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                            Checkbox(
                                checked = task.completed,
                                onCheckedChange = { checked ->
                                    tasks[index] = task.copy(completed = checked, updatedAt = System.currentTimeMillis())
                                    persistTasks()
                                }
                            )
                            Text(task.title, modifier = Modifier.weight(1f))
                            Button(onClick = {
                                tasks.removeAt(index)
                                persistTasks()
                                val deleted = JSONArray(preferences.getString("deleted_planner_ids", "[]") ?: "[]")
                                deleted.put(task.id)
                                preferences.edit().putString("deleted_planner_ids", deleted.toString()).apply()
                                val signedIn = authSession
                                if (signedIn != null) authScope.launch {
                                    runCatching {
                                        val pending = (0 until deleted.length()).map { deleted.getString(it) }
                                        authClient.deletePlannerRows(signedIn, pending)
                                    }.onSuccess { preferences.edit().remove("deleted_planner_ids").apply() }
                                        .onFailure { cloudSyncMessage = "حذف در صف همگام‌سازی قرار گرفت؛ با اتصال بعدی اعمال می‌شود." }
                                }
                            }) { Text("حذف") }
                        }
                    }
                }
                Text(
                    cloudSyncMessage,
                    style = MaterialTheme.typography.bodySmall
                )
            }
        }
    }
}
