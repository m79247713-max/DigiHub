package app.digihub

import android.content.Context
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import org.json.JSONArray
import org.json.JSONObject

private data class PracticeQuestion(
    val id: String, val subject: String, val stem: String,
    val options: List<String>, val correctIndex: Int, val explanation: String
)

@Composable
fun PracticeExam(context: Context) {
    val preferences = remember { context.getSharedPreferences("digihub_practice_exam", Context.MODE_PRIVATE) }
    val activeQuestions = remember {
        mutableStateListOf<PracticeQuestion>().apply {
            runCatching {
                val root = JSONObject(preferences.getString("active", "{}") ?: "{}")
                val array = root.optJSONArray("questions") ?: JSONArray()
                for (i in 0 until array.length()) {
                    val q = array.getJSONObject(i)
                    val choices = q.getJSONArray("options")
                    add(PracticeQuestion(q.getString("id"), q.getString("subject"), q.getString("stem"),
                        (0 until choices.length()).map { choices.getString(it) }, q.optInt("correctIndex"), q.optString("explanation")))
                }
            }
        }
    }
    val answers = remember {
        mutableStateMapOf<String, Int>().apply {
            runCatching {
                val obj = JSONObject(preferences.getString("active_answers", "{}") ?: "{}")
                obj.keys().forEach { key -> put(key, obj.getInt(key)) }
            }
        }
    }
    var endAtMillis by remember { mutableStateOf(preferences.getLong("end_at", 0L)) }
    var remaining by remember { mutableIntStateOf(if (endAtMillis > 0) ((endAtMillis - System.currentTimeMillis()).coerceAtLeast(0) / 1000).toInt() else 0) }
    var questionCount by remember { mutableStateOf("5") }
    var durationMinutes by remember { mutableIntStateOf(20) }
    var lastScore by remember { mutableStateOf(preferences.getString("last_score", "") ?: "") }
    var finished by remember { mutableStateOf(activeQuestions.isEmpty() || endAtMillis == 0L) }

    fun persistActive() {
        val array = JSONArray()
        activeQuestions.forEach { q ->
            array.put(JSONObject().put("id", q.id).put("subject", q.subject).put("stem", q.stem)
                .put("options", JSONArray(q.options)).put("correctIndex", q.correctIndex).put("explanation", q.explanation))
        }
        val answerJson = JSONObject()
        answers.forEach { (id, value) -> answerJson.put(id, value) }
        preferences.edit().putString("active", JSONObject().put("questions", array).toString())
            .putString("active_answers", answerJson.toString()).putLong("end_at", endAtMillis).apply()
    }

    fun finish() {
        if (activeQuestions.isEmpty() || finished) return
        val correct = activeQuestions.count { answers[it.id] == it.correctIndex }
        val percent = (correct * 100) / activeQuestions.size
        lastScore = "$correct از ${activeQuestions.size} · $percent٪"
        preferences.edit().putString("last_score", lastScore).putLong("end_at", 0L).apply()
        endAtMillis = 0L
        finished = true
    }

    LaunchedEffect(endAtMillis, finished) {
        if (endAtMillis > 0L && !finished) {
            while (true) {
                val left = ((endAtMillis - System.currentTimeMillis()).coerceAtLeast(0) / 1000).toInt()
                remaining = left
                if (left <= 0) { finish(); break }
                delay(1000)
            }
        }
    }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp)) {
        Text("آزمون تمرینی", style = MaterialTheme.typography.titleLarge)
        Text("آزمون زمان‌دار از بانک سؤال شخصی؛ پاسخ‌ها به‌صورت خودکار ذخیره می‌شوند.", style = MaterialTheme.typography.bodySmall)
        if (activeQuestions.isEmpty() || finished) {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf("5", "10", "all").forEach { value ->
                    OutlinedButton(onClick = { questionCount = value }) { Text(if (value == "all") "همه" else value) }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf(10, 20, 30, 45).forEach { value ->
                    OutlinedButton(onClick = { durationMinutes = value }) { Text("$value دقیقه") }
                }
            }
            Button(onClick = {
                val source = runCatching {
                    val array = JSONArray(context.getSharedPreferences("digihub_question_bank", Context.MODE_PRIVATE).getString("questions", "[]") ?: "[]")
                    (0 until array.length()).map { i ->
                        val q = array.getJSONObject(i)
                        val choices = q.getJSONArray("options")
                        PracticeQuestion(q.getString("id"), q.getString("subject"), q.getString("stem"),
                            (0 until choices.length()).map { choices.getString(it) }, q.optInt("correctIndex"), q.optString("explanation"))
                    }
                }.getOrDefault(emptyList())
                val selected = source.shuffled().let { if (questionCount == "all") it else it.take(questionCount.toIntOrNull() ?: 5) }
                if (selected.isNotEmpty()) {
                    activeQuestions.clear(); activeQuestions.addAll(selected)
                    answers.clear()
                    endAtMillis = System.currentTimeMillis() + durationMinutes * 60_000L
                    remaining = durationMinutes * 60
                    finished = false
                    lastScore = ""
                    persistActive()
                }
            }, enabled = true) { Text("شروع آزمون") }
            if (lastScore.isNotBlank()) Text("نتیجه آخرین آزمون: $lastScore", style = MaterialTheme.typography.titleMedium)
            if (activeQuestions.isEmpty()) Text("برای شروع، ابتدا سؤال‌هایی در بانک سؤال شخصی ثبت کن.", style = MaterialTheme.typography.bodySmall)
            else if (finished) {
                activeQuestions.forEachIndexed { index, q ->
                    Column(modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp)) {
                        Text("${index + 1}. ${q.stem}")
                        Text("پاسخ صحیح: گزینه ${q.correctIndex + 1}")
                        if (q.explanation.isNotBlank()) Text(q.explanation, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        } else {
            Text("زمان باقی‌مانده: ${remaining / 60}:${(remaining % 60).toString().padStart(2, '0')}", style = MaterialTheme.typography.titleMedium)
            Text("${answers.size} از ${activeQuestions.size} پاسخ داده‌شده", style = MaterialTheme.typography.bodySmall)
            activeQuestions.forEachIndexed { index, q ->
                Column(modifier = Modifier.fillMaxWidth().padding(vertical = 5.dp)) {
                    Text("${index + 1}. ${q.stem}", style = MaterialTheme.typography.titleMedium)
                    q.options.forEachIndexed { optionIndex, option ->
                        Row(modifier = Modifier.fillMaxWidth()) {
                            RadioButton(selected = answers[q.id] == optionIndex, onClick = {
                                answers[q.id] = optionIndex
                                persistActive()
                            })
                            Text(option, modifier = Modifier.padding(top = 12.dp))
                        }
                    }
                }
            }
            Button(onClick = { finish() }) { Text("پایان و ثبت آزمون") }
        }
        Text("این بخش آزمون تمرینی شخصی است؛ آزمون رسمی و تصحیح نهایی باید سمت سرور انجام شود.", style = MaterialTheme.typography.bodySmall)
    }
}
