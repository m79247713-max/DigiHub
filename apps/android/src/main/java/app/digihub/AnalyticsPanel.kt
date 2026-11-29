package app.digihub

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

@Composable
fun AnalyticsPanel(sessions: List<Triple<String, Int, Long>>) {
    val zone = remember { ZoneId.systemDefault() }
    val days = remember(sessions) {
        (6 downTo 0).map { offset ->
            val date = LocalDate.now().minusDays(offset.toLong())
            val seconds = sessions.filter { session ->
                Instant.ofEpochMilli(session.third).atZone(zone).toLocalDate() == date
            }.sumOf { it.second }
            date to seconds
        }
    }
    val total = days.sumOf { it.second }
    val maxSeconds = (days.maxOfOrNull { it.second } ?: 0).coerceAtLeast(1)
    val subjects = remember(sessions) {
        sessions.groupBy { it.first.ifBlank { "مطالعه آزاد" } }
            .mapValues { entry -> entry.value.sumOf { it.second } }
            .toList().sortedByDescending { it.second }.take(5)
    }
    val dateFormatter = remember { DateTimeFormatter.ofPattern("EEE", Locale("fa", "IR")) }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp)) {
        Text("گزارش مطالعه", style = MaterialTheme.typography.titleLarge)
        Text("مجموع هفت روز اخیر: ${total / 3600} ساعت و ${(total % 3600) / 60} دقیقه")
        days.forEach { (date, seconds) ->
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(date.format(dateFormatter), modifier = Modifier.width(42.dp), style = MaterialTheme.typography.labelSmall)
                Box(
                    modifier = Modifier.weight(1f).height(12.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(MaterialTheme.colorScheme.surfaceVariant)
                ) {
                    Box(
                        modifier = Modifier.fillMaxWidth(seconds.toFloat() / maxSeconds.toFloat())
                            .height(12.dp).background(MaterialTheme.colorScheme.primary)
                    )
                }
                Text("${seconds / 60} دقیقه", style = MaterialTheme.typography.labelSmall)
            }
        }
        if (subjects.isNotEmpty()) {
            Text("درس‌های پرتکرار", style = MaterialTheme.typography.titleMedium)
            subjects.forEach { (subject, seconds) ->
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text(subject)
                    Text("${seconds / 60} دقیقه", style = MaterialTheme.typography.bodySmall)
                }
            }
        }
        if (sessions.isEmpty()) Text("با ثبت جلسه‌های مطالعه، گزارش هفتگی اینجا نمایش داده می‌شود.", style = MaterialTheme.typography.bodySmall)
    }
}
