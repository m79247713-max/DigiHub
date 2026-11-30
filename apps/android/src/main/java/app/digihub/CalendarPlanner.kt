package app.digihub

import android.content.Context
import android.icu.text.SimpleDateFormat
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
import java.util.Date
import java.util.Locale
import java.text.NumberFormat
import kotlinx.coroutines.launch

private data class LocalCalendarEvent(val id: String, val title: String, val dateKey: String, val updatedAt: Long = System.currentTimeMillis())

private val persianMonthNames = listOf(
    "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
    "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"
)
private val persianNumberFormat = NumberFormat.getInstance(Locale("fa", "IR"))
private val persianCalendarLocale = Locale.forLanguageTag("fa-IR-u-ca-persian")
private val gregorianCalendarLocale = Locale.forLanguageTag("fa-IR-u-ca-gregory")
private fun calendarFor(modeJalali: Boolean) = Calendar.getInstance(if (modeJalali) persianCalendarLocale else gregorianCalendarLocale)
private fun isoDate(calendar: Calendar): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(calendar.time)
private fun normalizeEventDate(value: String): String {
    val parts = value.split("-").mapNotNull { it.toIntOrNull() }
    if (parts.size != 3 || parts[0] !in 1300..1500) return value
    return runCatching {
        calendarFor(true).apply {
            clear()
            set(parts[0], parts[1] - 1, parts[2], 12, 0, 0)
        }.let { isoDate(it) }
    }.getOrDefault(value)
}

@Composable
fun CalendarPlanner(context: Context, session: DigiHubSession?, authClient: SupabaseRest) {
    val preferences = remember { context.getSharedPreferences("digihub_calendar", Context.MODE_PRIVATE) }
    val deletedEventIds = remember {
        mutableStateListOf<String>().apply {
            val saved = preferences.getString("deleted_event_ids", "[]") ?: "[]"
            runCatching {
                val array = JSONArray(saved)
                for (index in 0 until array.length()) add(array.getString(index))
            }
        }
    }
    val events = remember {
        mutableStateListOf<LocalCalendarEvent>().apply {
            val saved = preferences.getString("events", "[]") ?: "[]"
            runCatching {
                val array = JSONArray(saved)
                for (index in 0 until array.length()) {
                    val item = array.getJSONObject(index)
                    add(LocalCalendarEvent(item.getString("id"), item.getString("title"), normalizeEventDate(item.getString("dateKey")), item.optLong("updatedAt", 0L)))
                }
            }
        }
    }
    var jalaliMode by remember { mutableStateOf(true) }
    var monthAnchorMillis by remember { mutableStateOf(System.currentTimeMillis()) }
    var selectedDate by remember { mutableStateOf(isoDate(Calendar.getInstance())) }
    var eventDraft by remember { mutableStateOf("") }
    var cloudReady by remember { mutableStateOf(false) }
    var cloudMessage by remember { mutableStateOf("رویدادهای تقویم روی همین دستگاه ذخیره می‌شوند.") }
    val syncScope = androidx.compose.runtime.rememberCoroutineScope()

    fun eventPayload(): JSONArray = JSONArray().also { array ->
        events.forEach { event ->
            array.put(JSONObject().put("id", event.id).put("title", event.title).put("dateKey", event.dateKey).put("updatedAt", event.updatedAt))
        }
    }

    LaunchedEffect(session?.userId) {
        cloudReady = false
        val signedIn = session ?: run {
            cloudMessage = "برای همگام‌سازی تقویم وارد حساب شوید."
            return@LaunchedEffect
        }
        cloudMessage = "در حال دریافت رویدادهای ابری…"
        runCatching { authClient.syncCalendarEvents(signedIn, eventPayload(), deletedEventIds.toList()) }
            .onSuccess { merged ->
                events.clear()
                for (i in 0 until merged.length()) {
                    val item = merged.getJSONObject(i)
                    events.add(LocalCalendarEvent(item.getString("id"), item.getString("title"), normalizeEventDate(item.getString("dateKey")), item.optLong("updatedAt", 0L)))
                }
                cloudReady = true
                deletedEventIds.clear()
                preferences.edit().remove("deleted_event_ids").apply()
                cloudMessage = "رویدادهای تقویم با حساب کاربری همگام شدند."
            }
            .onFailure {
                cloudMessage = "همگام‌سازی تقویم ناموفق بود؛ اطلاعات محلی حفظ شدند."
            }
    }
    val month = remember(monthAnchorMillis, jalaliMode) {
        calendarFor(jalaliMode).apply {
            timeInMillis = monthAnchorMillis
            set(Calendar.DAY_OF_MONTH, 1)
        }
    }
    val year = month.get(Calendar.YEAR)
    val monthIndex = month.get(Calendar.MONTH)
    val dayCount = month.getActualMaximum(Calendar.DAY_OF_MONTH)
    val offset = (month.get(Calendar.DAY_OF_WEEK) - Calendar.SATURDAY + 7) % 7
    val monthName = if (jalaliMode) persianMonthNames[monthIndex] else SimpleDateFormat("MMMM", gregorianCalendarLocale).format(month.time) ?: ""
    val visibleEvents = events.filter { it.dateKey == selectedDate }
    val selectedDateLabel = runCatching {
        val parsed = SimpleDateFormat("yyyy-MM-dd", Locale.US).parse(selectedDate) ?: Date()
        val locale = if (jalaliMode) persianCalendarLocale else gregorianCalendarLocale
        SimpleDateFormat("d MMMM yyyy", locale).format(parsed)
    }.getOrDefault(selectedDate)

    LaunchedEffect(events.toList()) {
        val array = JSONArray()
        events.forEach { event ->
            array.put(JSONObject().put("id", event.id).put("title", event.title).put("dateKey", event.dateKey).put("updatedAt", event.updatedAt))
        }
        preferences.edit().putString("events", array.toString()).apply()
    }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text("تقویم ${if (jalaliMode) "شمسی" else "میلادی"}", style = MaterialTheme.typography.titleLarge)
            Button(onClick = { jalaliMode = !jalaliMode; monthAnchorMillis = System.currentTimeMillis() }) {
                Text(if (jalaliMode) "نمای میلادی" else "نمای شمسی")
            }
        }
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Button(onClick = {
                val previous = calendarFor(jalaliMode).apply {
                    timeInMillis = monthAnchorMillis
                    set(Calendar.DAY_OF_MONTH, 1)
                    add(Calendar.MONTH, -1)
                }
                monthAnchorMillis = previous.timeInMillis
            }) { Text("ماه قبل") }
            Text(
                "$monthName ${persianNumberFormat.format(year)}",
                modifier = Modifier.padding(top = 14.dp),
                style = MaterialTheme.typography.titleMedium
            )
            Button(onClick = {
                val next = calendarFor(jalaliMode).apply {
                    timeInMillis = monthAnchorMillis
                    set(Calendar.DAY_OF_MONTH, 1)
                    add(Calendar.MONTH, 1)
                }
                monthAnchorMillis = next.timeInMillis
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
                val dayCalendar = calendarFor(jalaliMode).apply {
                    timeInMillis = monthAnchorMillis
                    set(Calendar.DAY_OF_MONTH, day)
                }
                val key = isoDate(dayCalendar)
                Button(
                    onClick = { selectedDate = key },
                    modifier = Modifier.padding(2.dp).height(36.dp),
                    contentPadding = PaddingValues(0.dp)
                ) {
                    Text(persianNumberFormat.format(day))
                }
            }
        }
        Text("رویدادهای $selectedDateLabel")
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
                    val newEvent = LocalCalendarEvent(java.util.UUID.randomUUID().toString(), title, selectedDate, System.currentTimeMillis())
                    events.add(newEvent)
                    eventDraft = ""
                    val signedIn = session
                    if (signedIn != null && cloudReady) {
                        syncScope.launch {
                            runCatching { authClient.syncCalendarEvents(signedIn, eventPayload(), deletedEventIds.toList()) }
                                .onSuccess {
                                    deletedEventIds.clear()
                                    preferences.edit().remove("deleted_event_ids").apply()
                                }
                                .onFailure { cloudMessage = "ذخیره رویداد در فضای ابری ناموفق بود؛ رویداد محلی باقی ماند." }
                        }
                    }
                }
            },
            enabled = eventDraft.isNotBlank()
        ) { Text("ثبت رویداد") }
        visibleEvents.forEach { event ->
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(event.title, modifier = Modifier.weight(1f).padding(top = 10.dp))
                Button(onClick = {
                    events.remove(event)
                    if (!deletedEventIds.contains(event.id)) deletedEventIds.add(event.id)
                    preferences.edit().putString("deleted_event_ids", JSONArray(deletedEventIds).toString()).apply()
                    val signedIn = session
                    if (signedIn != null && cloudReady) {
                        syncScope.launch {
                            runCatching { authClient.deletePlannerRows(signedIn, deletedEventIds.toList()) }
                                .onSuccess {
                                    deletedEventIds.clear()
                                    preferences.edit().remove("deleted_event_ids").apply()
                                }
                                .onFailure { cloudMessage = "حذف در صف همگام‌سازی قرار گرفت؛ با اتصال بعدی اعمال می‌شود." }
                        }
                    }
                }) { Text("حذف") }
            }
        }
        if (visibleEvents.isEmpty()) Text("برای این روز رویدادی ثبت نشده است.", style = MaterialTheme.typography.bodySmall)
        Text(cloudMessage, style = MaterialTheme.typography.bodySmall)
    }
}
