package app.digihub

import android.content.Context
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate

private val backupGroups = mapOf(
    "digihub_planner" to listOf("tasks", "study_sessions"),
    "digihub_calendar" to listOf("events"),
    "digihub_study_tools" to listOf("notes", "mistakes"),
    "digihub_question_bank" to listOf("questions"),
    "digihub_practice_exam" to listOf("active", "active_answers", "last_score")
)
private val backupLongKeys = mapOf("digihub_practice_exam" to listOf("end_at"))
private val backupArrayKeys = setOf("tasks", "study_sessions", "events", "notes", "mistakes", "questions")
private val backupObjectKeys = setOf("active", "active_answers")

@Composable
fun BackupRestore(context: Context) {
    var message by remember { mutableStateOf("") }

    val exportLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.CreateDocument("application/json")
    ) { uri ->
        if (uri != null) {
            runCatching {
                val root = JSONObject()
                    .put("product", "DigiHub")
                    .put("schemaVersion", 1)
                    .put("exportedAt", System.currentTimeMillis())
                val data = JSONObject()
                backupGroups.forEach { (group, keys) ->
                    val prefs = context.getSharedPreferences(group, Context.MODE_PRIVATE)
                    val values = JSONObject()
                    keys.forEach { key ->
                        val fallback = when {
                            backupArrayKeys.contains(key) -> "[]"
                            backupObjectKeys.contains(key) -> "{}"
                            else -> ""
                        }
                        values.put(key, prefs.getString(key, fallback) ?: fallback)
                    }
                    backupLongKeys[group]?.forEach { key ->
                        values.put(key, prefs.getLong(key, 0L).toString())
                    }
                    data.put(group, values)
                }
                root.put("data", data)
                context.contentResolver.openOutputStream(uri)?.bufferedWriter()?.use { it.write(root.toString(2)) }
                    ?: error("امکان نوشتن فایل وجود ندارد.")
            }.onSuccess { message = "نسخه پشتیبان ذخیره شد." }
                .onFailure { message = it.message ?: "ساخت نسخه پشتیبان ناموفق بود." }
        }
    }

    val importLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) {
            runCatching {
                val raw = context.contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() }
                    ?: error("خواندن فایل ناموفق بود.")
                require(raw.length <= 5 * 1024 * 1024) { "حجم فایل بیشتر از ۵ مگابایت است." }
                val root = JSONObject(raw)
                require(root.optString("product") == "DigiHub" && root.optInt("schemaVersion") == 1) { "فایل پشتیبان معتبر نیست." }
                val data = root.getJSONObject("data")
                backupGroups.forEach { (group, keys) ->
                    val values = data.optJSONObject(group) ?: return@forEach
                    val editor = context.getSharedPreferences(group, Context.MODE_PRIVATE).edit()
                    keys.forEach { key ->
                        if (values.has(key)) {
                            val encoded = values.getString(key)
                            if (backupArrayKeys.contains(key)) JSONArray(encoded)
                            if (backupObjectKeys.contains(key)) JSONObject(encoded)
                            editor.putString(key, encoded)
                        }
                    }
                    backupLongKeys[group]?.forEach { key ->
                        if (values.has(key)) {
                            val value = values.getString(key).toLongOrNull() ?: error("مقدار زمان آزمون معتبر نیست.")
                            editor.putLong(key, value)
                        }
                    }
                    editor.apply()
                }
            }.onSuccess { message = "بازیابی انجام شد. برای بارگذاری داده‌ها، برنامه را دوباره باز کن." }
                .onFailure { message = it.message ?: "بازیابی ناموفق بود." }
        }
    }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
        Text("پشتیبان‌گیری و بازیابی", style = MaterialTheme.typography.titleLarge)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = { exportLauncher.launch("digihub-backup-${LocalDate.now()}.json") }) { Text("ساخت پشتیبان") }
            Button(onClick = { importLauncher.launch(arrayOf("application/json", "text/json")) }) { Text("بازیابی فایل") }
        }
        if (message.isNotBlank()) Text(message, style = MaterialTheme.typography.bodySmall)
        Text("فایل پشتیبان شامل اطلاعات شخصی است؛ آن را در محل امن نگه‌دار.", style = MaterialTheme.typography.bodySmall)
    }
}
