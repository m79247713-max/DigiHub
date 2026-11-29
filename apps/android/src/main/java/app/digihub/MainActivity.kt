package app.digihub

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { DigiHubApp() }
    }
}

@Composable
private fun DigiHubApp() {
    MaterialTheme(
        colorScheme = darkColorScheme(
            primary = Color(0xFF9B7BFF),
            background = Color(0xFF090B25),
            surface = Color(0xFF151735)
        )
    ) {
        Surface(
            modifier = Modifier.fillMaxSize(),
            color = Color(0xFF090B25)
        ) {
            DashboardScreen()
        }
    }
}

@Composable
private fun DashboardScreen() {
    var selected by remember { mutableStateOf("داشبورد") }
    val pages = listOf("داشبورد", "برنامه‌ریز", "کتابخانه", "آزمون‌ها")

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xFF090B25))
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Column {
                Text("DigiHub", color = Color.White, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                Text("دیجی‌هاب · فضای یادگیری", color = Color(0xFFAAA7CA), fontSize = 12.sp)
            }
            Text("دانش‌آموز", color = Color(0xFFBDAAFF), fontSize = 12.sp)
        }

        Card(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(22.dp),
            colors = CardDefaults.cardColors(containerColor = Color.Transparent)
        ) {
            Column(
                modifier = Modifier
                    .background(
                        Brush.linearGradient(
                            listOf(Color(0xFF30236F), Color(0xFF174A83))
                        )
                    )
                    .padding(22.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Text("مسیر یادگیری تو", color = Color(0xFFD5C8FF), fontSize = 12.sp)
                Text("هر روز، یک قدم جلوتر.", color = Color.White, fontSize = 22.sp, fontWeight = FontWeight.Bold)
                Text("برنامه‌ات را مدیریت کن و پیشرفتت را ببین.", color = Color(0xFFD1D5F4), fontSize = 12.sp)
            }
        }

        Text("نمای کلی", color = Color.White, fontSize = 17.sp, fontWeight = FontWeight.Bold)
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            SummaryCard("زمان مطالعه", "۱:۳۵", Modifier.weight(1f))
            SummaryCard("کارهای امروز", "۳ از ۵", Modifier.weight(1f))
        }

        Text("دسترسی سریع", color = Color.White, fontSize = 17.sp, fontWeight = FontWeight.Bold)
        pages.forEach { page ->
            Button(
                onClick = { selected = page },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(page)
            }
        }
        Spacer(Modifier.size(2.dp))
        Text("بخش انتخاب‌شده: $selected", color = Color(0xFFAAA7CA), fontSize = 11.sp)
        Text(
            "نسخه پایه رابط کاربری؛ هنوز به سرویس و ذخیره‌سازی متصل نیست.",
            color = Color(0xFF777694),
            fontSize = 10.sp
        )
    }
}

@Composable
private fun SummaryCard(title: String, value: String, modifier: Modifier = Modifier) {
    Card(
        modifier = modifier,
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = Color(0xFF171A3B))
    ) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Text(title, color = Color(0xFFA9A7C5), fontSize = 11.sp)
            Text(value, color = Color.White, fontSize = 18.sp, fontWeight = FontWeight.Bold)
        }
    }
}
