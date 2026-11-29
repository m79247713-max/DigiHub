package app.digihub

import android.content.Context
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import org.json.JSONArray
import org.json.JSONObject

private data class PlannerTask(val title: String, val completed: Boolean = false)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { DigiHubApp(applicationContext) }
    }
}

@Composable
private fun DigiHubApp(context: Context) {
    val preferences = remember { context.getSharedPreferences("digihub_planner", Context.MODE_PRIVATE) }
    val tasks = remember {
        mutableStateListOf<PlannerTask>().apply {
            val saved = preferences.getString("tasks", "[]") ?: "[]"
            runCatching {
                val array = JSONArray(saved)
                for (index in 0 until array.length()) {
                    val item = array.getJSONObject(index)
                    add(PlannerTask(item.getString("title"), item.optBoolean("completed")))
                }
            }
        }
    }
    var draft by remember { mutableStateOf("") }

    fun persist() {
        val array = JSONArray()
        tasks.forEach { task ->
            array.put(JSONObject().put("title", task.title).put("completed", task.completed))
        }
        preferences.edit().putString("tasks", array.toString()).apply()
    }

    MaterialTheme {
        Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
            Column(
                modifier = Modifier.fillMaxSize().padding(22.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp)
            ) {
                Text("DigiHub", style = MaterialTheme.typography.headlineLarge)
                Text("برنامه‌ریز شخصی", style = MaterialTheme.typography.titleLarge)
                Text("کارهای روزت را ثبت کن و انجام‌شدنشان را پیگیری کن.")
                Row(verticalAlignment = Alignment.CenterVertically) {
                    OutlinedTextField(
                        value = draft,
                        onValueChange = { draft = it },
                        modifier = Modifier.weight(1f),
                        label = { Text("کار جدید") },
                        singleLine = true
                    )
                    Button(
                        onClick = {
                            val title = draft.trim()
                            if (title.isNotEmpty()) {
                                tasks.add(PlannerTask(title))
                                draft = ""
                                persist()
                            }
                        },
                        modifier = Modifier.padding(start = 8.dp)
                    ) { Text("افزودن") }
                }
                val completed = tasks.count { it.completed }
                Text("پیشرفت امروز: ${completed} از ${tasks.size}")
                LazyColumn(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    itemsIndexed(tasks) { index, task ->
                        Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                            Checkbox(
                                checked = task.completed,
                                onCheckedChange = { checked ->
                                    tasks[index] = task.copy(completed = checked)
                                    persist()
                                }
                            )
                            Text(task.title, modifier = Modifier.weight(1f))
                            Button(onClick = {
                                tasks.removeAt(index)
                                persist()
                            }) { Text("حذف") }
                        }
                    }
                }
                Spacer(Modifier.height(4.dp))
                Text(
                    "اطلاعات این نسخه روی همین دستگاه ذخیره می‌شود؛ همگام‌سازی ابری هنوز متصل نیست.",
                    style = MaterialTheme.typography.bodySmall
                )
            }
        }
    }
}
