package app.digihub

import android.content.Context
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import org.json.JSONArray
import org.json.JSONObject

private data class PersonalQuestion(
    val id: String, val subject: String, val chapter: String, val grade: Int,
    val stem: String, val options: List<String>, val correctIndex: Int, val explanation: String
)

@Composable
fun PersonalQuestionBank(context: Context) {
    val preferences = remember { context.getSharedPreferences("digihub_question_bank", Context.MODE_PRIVATE) }
    val questions = remember {
        mutableStateListOf<PersonalQuestion>().apply {
            runCatching {
                val array = JSONArray(preferences.getString("questions", "[]") ?: "[]")
                for (i in 0 until array.length()) {
                    val q = array.getJSONObject(i)
                    val choices = q.getJSONArray("options")
                    add(PersonalQuestion(q.getString("id"), q.getString("subject"), q.optString("chapter"), q.optInt("grade", 9),
                        q.getString("stem"), (0 until choices.length()).map { choices.getString(it) }, q.optInt("correctIndex"), q.optString("explanation")))
                }
            }
        }
    }
    var subject by remember { mutableStateOf("") }
    var chapter by remember { mutableStateOf("") }
    var stem by remember { mutableStateOf("") }
    var option1 by remember { mutableStateOf("") }
    var option2 by remember { mutableStateOf("") }
    var option3 by remember { mutableStateOf("") }
    var option4 by remember { mutableStateOf("") }
    var explanation by remember { mutableStateOf("") }
    var correct by remember { mutableIntStateOf(0) }
    val revealed = remember { mutableStateListOf<String>() }

    fun save() {
        val array = JSONArray()
        questions.forEach { q ->
            array.put(JSONObject().put("id", q.id).put("subject", q.subject).put("chapter", q.chapter).put("grade", q.grade)
                .put("stem", q.stem).put("options", JSONArray(q.options)).put("correctIndex", q.correctIndex).put("explanation", q.explanation))
        }
        preferences.edit().putString("questions", array.toString()).apply()
    }

    Column(verticalArrangement = Arrangement.spacedBy(7.dp), modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp)) {
        Text("بانک سؤال شخصی", style = MaterialTheme.typography.titleLarge)
        Text("سؤال‌های چهارگزینه‌ای خودت را ثبت و مرور کن.", style = MaterialTheme.typography.bodySmall)
        OutlinedTextField(subject, { subject = it }, modifier = Modifier.fillMaxWidth(), label = { Text("درس") }, singleLine = true)
        OutlinedTextField(chapter, { chapter = it }, modifier = Modifier.fillMaxWidth(), label = { Text("فصل یا مبحث") }, singleLine = true)
        OutlinedTextField(stem, { stem = it }, modifier = Modifier.fillMaxWidth(), label = { Text("متن سؤال") }, minLines = 2)
        listOf(option1, option2, option3, option4).forEachIndexed { index, value ->
            val setter: (String) -> Unit = when (index) {
                0 -> { v -> option1 = v }; 1 -> { v -> option2 = v }; 2 -> { v -> option3 = v }; else -> { v -> option4 = v }
            }
            Row(modifier = Modifier.fillMaxWidth()) {
                RadioButton(selected = correct == index, onClick = { correct = index })
                OutlinedTextField(value, setter, modifier = Modifier.weight(1f), label = { Text("گزینه ${index + 1} (انتخاب دکمه کنار گزینه به‌عنوان پاسخ صحیح)") }, singleLine = true)
            }
        }
        OutlinedTextField(explanation, { explanation = it }, modifier = Modifier.fillMaxWidth(), label = { Text("توضیح پاسخ (اختیاری)") }, minLines = 2)
        Button(onClick = {
            val choices = listOf(option1, option2, option3, option4)
            if (subject.isNotBlank() && stem.isNotBlank() && choices.all { it.isNotBlank() }) {
                questions.add(0, PersonalQuestion(java.util.UUID.randomUUID().toString(), subject.trim(), chapter.trim(), 9, stem.trim(), choices.map { it.trim() }, correct, explanation.trim()))
                subject = ""; chapter = ""; stem = ""; option1 = ""; option2 = ""; option3 = ""; option4 = ""; explanation = ""; correct = 0
                save()
            }
        }, enabled = subject.isNotBlank() && stem.isNotBlank() && listOf(option1, option2, option3, option4).all { it.isNotBlank() }) { Text("ذخیره سؤال") }
        Text("تعداد سؤال‌ها: ${questions.size}", style = MaterialTheme.typography.labelMedium)
        questions.take(30).forEach { q ->
            Column(modifier = Modifier.fillMaxWidth().padding(vertical = 6.dp)) {
                Text("${q.subject} · ${q.chapter}", style = MaterialTheme.typography.titleMedium)
                Text(q.stem)
                q.options.forEachIndexed { index, option -> Text("${index + 1}. $option", style = MaterialTheme.typography.bodySmall) }
                Button(onClick = {
                    if (revealed.contains(q.id)) revealed.remove(q.id) else revealed.add(q.id)
                }) { Text(if (revealed.contains(q.id)) "پنهان‌کردن پاسخ" else "نمایش پاسخ") }
                if (revealed.contains(q.id)) {
                    Text("پاسخ صحیح: گزینه ${q.correctIndex + 1}", color = MaterialTheme.colorScheme.primary)
                    if (q.explanation.isNotBlank()) Text(q.explanation)
                }
                Button(onClick = { questions.remove(q); save(); revealed.remove(q.id) }) { Text("حذف سؤال") }
            }
        }
        if (questions.isEmpty()) Text("هنوز سؤالی ثبت نشده است.")
        Text("این بانک شخصی و محلی است؛ پاسخ‌نامه آزمون رسمی باید در سمت سرور محافظت شود.", style = MaterialTheme.typography.bodySmall)
    }
}
