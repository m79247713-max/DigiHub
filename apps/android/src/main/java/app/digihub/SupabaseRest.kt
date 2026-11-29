package app.digihub

import android.content.Context
import java.net.HttpURLConnection
import java.net.URL
import org.json.JSONObject
import org.json.JSONArray
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

data class DigiHubSession(val accessToken: String, val refreshToken: String, val userId: String, val email: String)

class SupabaseRest(context: Context) {
    private val prefs = context.getSharedPreferences("digihub_auth", Context.MODE_PRIVATE)
    private val baseUrl = BuildConfig.SUPABASE_URL
    private val apiKey = BuildConfig.SUPABASE_PUBLISHABLE_KEY

    private fun request(path: String, method: String, body: JSONObject? = null, token: String? = null): JSONObject {
        val connection = (URL("$baseUrl$path").openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = 15000
            readTimeout = 15000
            setRequestProperty("apikey", apiKey)
            setRequestProperty("Accept", "application/json")
            if (token != null) setRequestProperty("Authorization", "Bearer $token")
            if (body != null) {
                doOutput = true
                setRequestProperty("Content-Type", "application/json")
            }
        }
        try {
            if (body != null) connection.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
            val code = connection.responseCode
            val stream = if (code in 200..299) connection.inputStream else connection.errorStream
            val text = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
            if (code !in 200..299) {
                val message = runCatching { JSONObject(text).optString("msg").ifBlank { JSONObject(text).optString("message") } }.getOrDefault("")
                throw IllegalStateException(message.ifBlank { "خطای ارتباط با سرور ($code)" })
            }
            return if (text.isBlank()) JSONObject() else JSONObject(text)
        } finally { connection.disconnect() }
    }

    suspend fun signIn(email: String, password: String): DigiHubSession = withContext(Dispatchers.IO) {
        val json = request("/auth/v1/token?grant_type=password", "POST",
            JSONObject().put("email", email.trim()).put("password", password))
        save(json)
    }

    suspend fun signUp(email: String, password: String, displayName: String): String = withContext(Dispatchers.IO) {
        val json = request("/auth/v1/signup", "POST",
            JSONObject().put("email", email.trim()).put("password", password)
                .put("data", JSONObject().put("display_name", displayName.trim())))
        if (!json.has("access_token")) "حساب ایجاد شد؛ ایمیل تأیید را بررسی کنید."
        else { save(json); "حساب ساخته شد و ورود انجام شد." }
    }

    suspend fun restoreSession(): DigiHubSession? = withContext(Dispatchers.IO) {
        val access = prefs.getString("access_token", null) ?: return@withContext null
        val refresh = prefs.getString("refresh_token", null) ?: ""
        try {
            val user = request("/auth/v1/user", "GET", token = access)
            DigiHubSession(access, refresh, user.getString("id"), user.optString("email"))
        } catch (_: Exception) {
            val refreshed = if (refresh.isNotBlank()) runCatching {
                request("/auth/v1/token?grant_type=refresh_token", "POST", JSONObject().put("refresh_token", refresh))
            }.getOrNull() else null
            if (refreshed == null) { signOut(); null } else save(refreshed)
        }
    }

    suspend fun signOut() = withContext(Dispatchers.IO) {
        val access = prefs.getString("access_token", null)
        if (access != null) runCatching { request("/auth/v1/logout", "POST", token = access) }
        prefs.edit().clear().apply()
    }

    private fun save(json: JSONObject): DigiHubSession {
        val access = json.getString("access_token")
        val refresh = json.optString("refresh_token")
        val user = json.getJSONObject("user")
        prefs.edit().putString("access_token", access).putString("refresh_token", refresh).apply()
        return DigiHubSession(access, refresh, user.getString("id"), user.optString("email"))
    }
    suspend fun syncPlannerAndSessions(session: DigiHubSession, localTasks: JSONArray, localSessions: JSONArray): JSONObject = withContext(Dispatchers.IO) {
        fun requestArray(path: String): JSONArray {
            val connection = (URL("$baseUrl/rest/v1/$path").openConnection() as HttpURLConnection).apply {
                requestMethod = "GET"; connectTimeout = 15000; readTimeout = 15000
                setRequestProperty("apikey", apiKey)
                setRequestProperty("Authorization", "Bearer ${session.accessToken}")
                setRequestProperty("Accept", "application/json")
            }
            try {
                val code = connection.responseCode
                val body = (if (code in 200..299) connection.inputStream else connection.errorStream)?.bufferedReader()?.use { it.readText() }.orEmpty()
                if (code !in 200..299) throw IllegalStateException("خطای دریافت اطلاعات ($code): $body")
                JSONArray(body)
            } finally { connection.disconnect() }
        }
        fun upsert(path: String, rows: JSONArray) {
            if (rows.length() == 0) return
            val connection = (URL("$baseUrl/rest/v1/$path?on_conflict=id").openConnection() as HttpURLConnection).apply {
                requestMethod = "POST"; connectTimeout = 15000; readTimeout = 15000; doOutput = true
                setRequestProperty("apikey", apiKey)
                setRequestProperty("Authorization", "Bearer ${session.accessToken}")
                setRequestProperty("Content-Type", "application/json")
                setRequestProperty("Prefer", "resolution=merge-duplicates,return=minimal")
            }
            try {
                connection.outputStream.use { it.write(rows.toString().toByteArray(Charsets.UTF_8)) }
                val code = connection.responseCode
                if (code !in 200..299) {
                    val body = connection.errorStream?.bufferedReader()?.use { it.readText() }.orEmpty()
                    throw IllegalStateException("خطای ذخیره اطلاعات ($code): $body")
                }
            } finally { connection.disconnect() }
        }
        val taskRows = JSONArray()
        for (i in 0 until localTasks.length()) {
            val item = localTasks.getJSONObject(i)
            taskRows.put(JSONObject().put("id", item.getString("id")).put("owner_id", session.userId)
                .put("title", item.getString("title")).put("details", "")
                .put("is_all_day", true).put("completed_at", if (item.optBoolean("completed")) java.time.Instant.now().toString() else JSONObject.NULL)
                .put("recurrence", JSONObject()))
        }
        val sessionRows = JSONArray()
        for (i in 0 until localSessions.length()) {
            val item = localSessions.getJSONObject(i)
            val endedAt = item.optLong("endedAt")
            val seconds = item.optInt("seconds")
            sessionRows.put(JSONObject().put("id", item.getString("id")).put("owner_id", session.userId)
                .put("subject", item.optString("subject", "مطالعه آزاد"))
                .put("started_at", java.time.Instant.ofEpochMilli(endedAt - seconds * 1000L).toString())
                .put("ended_at", java.time.Instant.ofEpochMilli(endedAt).toString())
                .put("duration_seconds", seconds).put("session_kind", "study"))
        }
        upsert("planner_entries", taskRows)
        upsert("study_sessions", sessionRows)
        val remoteTasks = requestArray("planner_entries?select=id,title,completed_at&owner_id=eq.${session.userId}")
        val remoteSessions = requestArray("study_sessions?select=id,subject,duration_seconds,ended_at&owner_id=eq.${session.userId}")
        val taskMap = linkedMapOf<String, JSONObject>()
        for (i in 0 until localTasks.length()) {
            val item = localTasks.getJSONObject(i)
            taskMap[item.getString("id")] = JSONObject().put("id", item.getString("id")).put("title", item.getString("title")).put("completed", item.optBoolean("completed"))
        }
        for (i in 0 until remoteTasks.length()) {
            val item = remoteTasks.getJSONObject(i)
            taskMap[item.getString("id")] = JSONObject().put("id", item.getString("id")).put("title", item.getString("title")).put("completed", !item.isNull("completed_at"))
        }
        val sessionMap = linkedMapOf<String, JSONObject>()
        for (i in 0 until localSessions.length()) {
            val item = localSessions.getJSONObject(i)
            sessionMap[item.getString("id")] = JSONObject().put("id", item.getString("id")).put("subject", item.optString("subject"))
                .put("seconds", item.optInt("seconds")).put("endedAt", item.optLong("endedAt"))
        }
        for (i in 0 until remoteSessions.length()) {
            val item = remoteSessions.getJSONObject(i)
            val endedMillis = runCatching { java.time.Instant.parse(item.optString("ended_at")).toEpochMilli() }.getOrDefault(0L)
            sessionMap[item.getString("id")] = JSONObject().put("id", item.getString("id")).put("subject", item.optString("subject"))
                .put("seconds", item.optInt("duration_seconds")).put("endedAt", endedMillis)
        }
        JSONObject().put("tasks", JSONArray(taskMap.values.toList())).put("sessions", JSONArray(sessionMap.values.toList()))
    }

}
