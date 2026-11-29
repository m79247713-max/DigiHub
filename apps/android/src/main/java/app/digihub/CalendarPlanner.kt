package app.digihub

import android.content.Context
import android.icu.util.Calendar
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import org.json.JSONArray
import org.json.JSONObject
import java.util.Locale
import java.text.NumberFormat

private data class LocalCalendarEvent(val id: String, val title: String, val dateKey: String)

private val persianMonthNames = listOf(
    "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
    "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
)
private val persianNumberFormat = NumberFormat.getInstance(Locale("fa", "IR"))

private fun calendarKey(year: Int, month: Int, day: Int): String = "$year-${month + 1}-$day"

@Composable
fun CalendarPlanner(context: Context) {
    val preferences = remember { context.getSharedPreferences("digihub_calendar", Context.MODE_PRIVATE) }
    val events = remember {
        mutableStateListOf<LocalCalendarEvent>().apply {
            val saved = preferences.getString("events", "[]") ?: "[]"
            runCatching {
                val array = JSONArray(saved)
                for (index in 0 until array.length()) {
                    val item = array.getJSONObject(index)
                    add(LocalCalendarEvent(item.getString("id"), item.getString("title"), item.getString("dateKey")))
                }
            }
        }
    }
    val now = remember { Calendar.getInstance(Locale.forLanguageTag("fa-IR-u-ca-persian")) }
    var monthAnchorMillis by remember { mutableStateOf(now.timeInMillis) }
    var selectedDate by remember {
        mutableStateOf(calendarKey(now.get(Calendar.YEAR), now.get(Calendar.MONTH), now.get(Calendar.DAY_OF_MONTH)))
    }
    var eventDraft by remember { mutableStateOf("") }
    val month = remember(monthAnchorMillis) {
        Calendar.getInstance(Locale.forLanguageTag("fa-IR-u-ca-persian")).apply {
            timeInMillis = monthAnchorMillis
            set(Calendar.DAY_OF_MONTH, 1)
        }
    }
    val year = month.get(Calendar.YEAR)
    val monthIndex = month.get(Calendar.MONTH)
    val dayCount = month.getActualMaximum(Calendar.DAY_OF_MONTH)
    val offset = (month.get(Calendar.DAY_OF_WEEK) - Calendar.SATURDAY + 7) % 7
    val visibleEvents = events.filter { it.dateKey == selectedDate }

    LaunchedEffect(events.toList()) {
        val array = JSONArray()
        events.forEach { event ->
            array.put(JSONObject().put("id", event.id).put("title", event.title).put("dateKey", event.dateKey))
        }
        preferences.edit().putString("events", array.toString()).apply()
    }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
        Text("تقویم شمسی", style = MaterialTheme.typography.titleLarge)
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Button(onClick = {
                val previous = Calendar.getInstance(Locale.forLanguageTag("fa-IR-u-ca-persian")).apply {
                    timeInMillis = monthAnchorMillis
                    set(Calendar.DAY_OF_MONTH, 1)
                    add(Calendar.MONTH, -1)
                }
                monthAnchorMillis = previous.timeInMillis
                selectedDate = calendarKey(previous.get(Calendar.YEAR), previous.get(Calendar.MONTH), 1)
            }) { Text("ماه قبل") }
            Text(
                "${persianMonthNames[monthIndex]} ${persianNumberFormat.format(year)}",
                modifier = Modifier.padding(top = 14.dp),
                style = MaterialTheme.typography.titleMedium
            )
            Button(onClick = {
                val next = Calendar.getInstance(Locale.forLanguageTag("fa-IR-u-ca-persian")).apply {
                    timeInMillis = monthAnchorMillis
                    set(Calendar.DAY_OF_MONTH, 1)
                    add(Calendar.MONTH, 1)
                }
                monthAnchorMillis = next.timeInMillis
                selectedDate = calendarKey(next.get(Calendar.YEAR), next.get(Calendar.MONTH), 1)
            }) { Text("ماه بعد") }
        }
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceAround) {
            listOf("ش", "ی", "د", "س", "چ", "پ", "ج").forEach { Text(it) }
        }
        LazyVerticalGrid(
            columns = GridCells.Fixed(7),
            modifier = Modifier.fillMaxWidth().height(220.dp),
            userScrollEnabled = false
        ) {
            items(offset) { Spacer(Modifier.height(38.dp)) }
            items(dayCount) { index ->
                val day = index + 1
                val key = calendarKey(year, monthIndex, day)
                Button(
                    onClick = { selectedDate = key },
                    modifier = Modifier.padding(2.dp).height(36.dp),
                    contentPadding = PaddingValues(0.dp)
                ) {
                    Text(persianNumberFormat.format(day))
                }
            }
        }
        Text("رویدادهای ${selectedDate.substringAfterLast('-')} ${persianMonthNames[monthIndex]}")
        OutlinedTextField(
            value = eventDraft,
            onValueChange = { eventDraft = it },
            modifier = Modifier.fillMaxWidth(),
            label = { Text("عنوان کلاس، امتحان یا رویداد") },
            singleLine = true
        )
        Button(
            onClick = {
                val title = eventDraft.trim()
                if (title.isNotEmpty()) {
                    events.add(LocalCalendarEvent(java.util.UUID.randomUUID().toString(), title, selectedDate))
                    eventDraft = ""
                }
            },
            enabled = eventDraft.isNotBlank()
        ) { Text("ثبت رویداد") }
        visibleEvents.forEach { event ->
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(event.title, modifier = Modifier.weight(1f).padding(top = 10.dp))
                Button(onClick = { events.remove(event) }) { Text("حذف") }
            }
        }
        if (visibleEvents.isEmpty()) Text("برای این روز رویدادی ثبت نشده است.", style = MaterialTheme.typography.bodySmall)
    }
}
