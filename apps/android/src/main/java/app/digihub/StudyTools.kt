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
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private data class StudyNote(val id: String, val title: String, val subject: String, val body: String)
private data class ReviewMistake(val id: String, val subject: String, val question: String, val correction: String, val nextReview: Long)

@Composable
fun StudyTools(context: Context) {
    val preferences = remember { context.getSharedPreferences("digihub_study_tools", Context.MODE_PRIVATE) }
    val notes = remember {
        mutableStateListOf<StudyNote>().apply {
            runCatching {
                val array = JSONArray(preferences.getString("notes", "[]") ?: "[]")
                for (i in 0 until array.length()) {
                    val item = array.getJSONObject(i)
                    add(StudyNote(item.getString("id"), item.getString("title"), item.optString("subject"), item.getString("body")))
                }
            }
        }
    }
    val mistakes = remember {
        mutableStateListOf<ReviewMistake>().apply {
            runCatching {
                val array = JSONArray(preferences.getString("mistakes", "[]") ?: "[]")
                for (i in 0 until array.length()) {
                    val item = array.getJSONObject(i)
                    add(ReviewMistake(item.getString("id"), item.optString("subject"), item.getString("question"), item.getString("correction"), item.optLong("nextReview")))
                }
            }
        }
    }
    var selectedTab by remember { mutableStateOf(0) }
    var noteTitle by remember { mutableStateOf("") }
    var noteSubject by remember { mutableStateOf("") }
    var noteBody by remember { mutableStateOf("") }
    var mistakeSubject by remember { mutableStateOf("") }
    var mistakeQuestion by remember { mutableStateOf("") }
    var mistakeCorrection by remember { mutableStateOf("") }

    fun saveNotes() {
        val array = JSONArray()
        notes.forEach { array.put(JSONObject().put("id", it.id).put("title", it.title).put("subject", it.subject).put("body", it.body)) }
        preferences.edit().putString("notes", array.toString()).apply()
    }
    fun saveMistakes() {
        val array = JSONArray()
        mistakes.forEach { array.put(JSONObject().put("id", it.id).put("subject", it.subject).put("question", it.question).put("correction", it.correction).put("nextReview", it.nextReview)) }
        preferences.edit().putString("mistakes", array.toString()).apply()
    }
    val dateFormat = remember { SimpleDateFormat("yyyy/MM/dd", Locale("fa", "IR")) }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp)) {
        Text("یادداشت‌ها و دفتر مرور", style = MaterialTheme.typography.titleLarge)
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = { selectedTab = 0 }) { Text("یادداشت‌ها (${notes.size})") }
            Button(onClick = { selectedTab = 1 }) { Text("دفتر اشتباهات (${mistakes.size})") }
        }
        if (selectedTab == 0) {
            OutlinedTextField(noteTitle, { noteTitle = it }, modifier = Modifier.fillMaxWidth(), label = { Text("عنوان یادداشت") }, singleLine = true)
            OutlinedTextField(noteSubject, { noteSubject = it }, modifier = Modifier.fillMaxWidth(), label = { Text("درس") }, singleLine = true)
            OutlinedTextField(noteBody, { noteBody = it }, modifier = Modifier.fillMaxWidth(), label = { Text("متن یادداشت") }, minLines = 3)
            Button(onClick = {
                if (noteTitle.isNotBlank() && noteBody.isNotBlank()) {
                    notes.add(0, StudyNote(java.util.UUID.randomUUID().toString(), noteTitle.trim(), noteSubject.trim(), noteBody.trim()))
                    noteTitle = ""; noteSubject = ""; noteBody = ""; saveNotes()
                }
            }, enabled = noteTitle.isNotBlank() && noteBody.isNotBlank()) { Text("ذخیره یادداشت") }
            notes.take(20).forEach { note ->
                Column(modifier = Modifier.fillMaxWidth().padding(vertical = 5.dp)) {
                    Text(note.title, style = MaterialTheme.typography.titleMedium)
                    if (note.subject.isNotBlank()) Text(note.subject, style = MaterialTheme.typography.labelSmall)
                    Text(note.body, style = MaterialTheme.typography.bodyMedium)
                    Button(onClick = { notes.remove(note); saveNotes() }) { Text("حذف") }
                }
            }
            if (notes.isEmpty()) Text("هنوز یادداشتی ثبت نشده است.")
        } else {
            OutlinedTextField(mistakeSubject, { mistakeSubject = it }, modifier = Modifier.fillMaxWidth(), label = { Text("درس یا مبحث") }, singleLine = true)
            OutlinedTextField(mistakeQuestion, { mistakeQuestion = it }, modifier = Modifier.fillMaxWidth(), label = { Text("شرح سؤال یا اشتباه") }, minLines = 2)
            OutlinedTextField(mistakeCorrection, { mistakeCorrection = it }, modifier = Modifier.fillMaxWidth(), label = { Text("پاسخ درست یا نکته اصلاحی") }, minLines = 2)
            Button(onClick = {
                if (mistakeQuestion.isNotBlank() && mistakeCorrection.isNotBlank()) {
                    mistakes.add(0, ReviewMistake(java.util.UUID.randomUUID().toString(), mistakeSubject.trim(), mistakeQuestion.trim(), mistakeCorrection.trim(), System.currentTimeMillis()))
                    mistakeSubject = ""; mistakeQuestion = ""; mistakeCorrection = ""; saveMistakes()
                }
            }, enabled = mistakeQuestion.isNotBlank() && mistakeCorrection.isNotBlank()) { Text("ثبت برای مرور") }
            mistakes.take(20).forEach { item ->
                Column(modifier = Modifier.fillMaxWidth().padding(vertical = 5.dp)) {
                    Text(item.subject.ifBlank { "بدون دسته‌بندی" }, style = MaterialTheme.typography.titleMedium)
                    Text("اشتباه: ${item.question}")
                    Text("اصلاح: ${item.correction}")
                    Text("مرور بعدی: ${dateFormat.format(Date(item.nextReview))}", style = MaterialTheme.typography.labelSmall)
                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        listOf(1, 3, 7).forEach { days ->
                            Button(onClick = {
                                val updated = item.copy(nextReview = System.currentTimeMillis() + days * 86_400_000L)
                                val index = mistakes.indexOfFirst { it.id == item.id }
                                if (index >= 0) mistakes[index] = updated
                                saveMistakes()
                            }) { Text(if (days == 1) "فردا" else "${days} روز") }
                        }
                        Button(onClick = { mistakes.remove(item); saveMistakes() }) { Text("حذف") }
                    }
                }
            }
            if (mistakes.isEmpty()) Text("هنوز موردی برای مرور ثبت نشده است.")
        }
        Text("اطلاعات به‌صورت محلی روی این دستگاه ذخیره می‌شود.", style = MaterialTheme.typography.bodySmall)
    }
}
