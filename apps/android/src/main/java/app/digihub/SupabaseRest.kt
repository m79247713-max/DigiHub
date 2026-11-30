package app.digihub

import android.content.Context
import java.net.HttpURLConnection
import java.net.URL
import android.net.Uri
import java.security.MessageDigest
import java.security.SecureRandom
import android.util.Base64
import org.json.JSONObject
import org.json.JSONArray
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

data class DigiHubSession(val accessToken: String, val refreshToken: String, val userId: String, val email: String)

class SupabaseRest(context: Context) {
    private val tokenStore = SecureTokenStore(context)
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

    fun createGoogleOAuthUrl(): Uri {
        val verifierBytes = ByteArray(32).also { SecureRandom().nextBytes(it) }
        val verifier = Base64.encodeToString(verifierBytes, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
        val challengeBytes = MessageDigest.getInstance("SHA-256").digest(verifier.toByteArray(Charsets.US_ASCII))
        val challenge = Base64.encodeToString(challengeBytes, Base64.URL_SAFE or Base64.NO_WRAP or Base64.NO_PADDING)
        tokenStore.put("oauth_code_verifier", verifier)
        val redirect = "app.digihub://login-callback"
        return Uri.parse("$baseUrl/auth/v1/authorize").buildUpon()
            .appendQueryParameter("provider", "google")
            .appendQueryParameter("redirect_to", redirect)
            .appendQueryParameter("code_challenge", challenge)
            .appendQueryParameter("code_challenge_method", "s256")
            .build()
    }

    suspend fun completeGoogleOAuth(callback: Uri): DigiHubSession = withContext(Dispatchers.IO) {
        val error = callback.getQueryParameter("error_description") ?: callback.getQueryParameter("error")
        if (!error.isNullOrBlank()) throw IllegalStateException("ورود با Google لغو شد یا خطا داشت: $error")
        val code = callback.getQueryParameter("code")
            ?: throw IllegalStateException("کد بازگشت از Google دریافت نشد.")
        val verifier = tokenStore.get("oauth_code_verifier")
            ?: throw IllegalStateException("اطلاعات نشست امن ورود پیدا نشد؛ دوباره تلاش کنید.")
        val json = request(
            "/auth/v1/token?grant_type=pkce",
            "POST",
            JSONObject().put("auth_code", code).put("code_verifier", verifier)
        )
        tokenStore.put("oauth_code_verifier", "")
        save(json)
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
        val access = tokenStore.get("access_token") ?: return@withContext null
        val refresh = tokenStore.get("refresh_token") ?: ""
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
        val access = tokenStore.get("access_token")
        if (access != null) runCatching { request("/auth/v1/logout", "POST", token = access) }
        tokenStore.clear()
    }

    private fun save(json: JSONObject): DigiHubSession {
        val access = json.getString("access_token")
        val refresh = json.optString("refresh_token")
        val user = json.getJSONObject("user")
        tokenStore.put("access_token", access)
        tokenStore.put("refresh_token", refresh)
        return DigiHubSession(access, refresh, user.getString("id"), user.optString("email"))
    }
    suspend fun syncPlannerAndSessions(session: DigiHubSession, localTasks: JSONArray, localSessions: JSONArray, deletedIds: List<String> = emptyList()): JSONObject = withContext(Dispatchers.IO) {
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
                return JSONArray(body)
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
        val remoteTasksBefore = requestArray("planner_entries?select=id,title,details,completed_at,updated_at&owner_id=eq.${session.userId}")
        val remoteTaskById = (0 until remoteTasksBefore.length()).associateBy(
            { remoteTasksBefore.getJSONObject(it).getString("id") },
            { remoteTasksBefore.getJSONObject(it) }
        )
        val taskRows = JSONArray()
        for (i in 0 until localTasks.length()) {
            val item = localTasks.getJSONObject(i)
            val id = item.getString("id")
            val localUpdatedAt = item.optLong("updatedAt", 0L)
            val remoteUpdatedAt = remoteTaskById[id]?.let { remote ->
                runCatching { java.time.Instant.parse(remote.optString("updated_at")).toEpochMilli() }.getOrDefault(0L)
            } ?: Long.MIN_VALUE
            if (remoteTaskById.containsKey(id) && localUpdatedAt < remoteUpdatedAt) continue
            val updatedAt = java.time.Instant.ofEpochMilli(localUpdatedAt).toString()
            taskRows.put(JSONObject().put("id", id).put("owner_id", session.userId)
                .put("title", item.getString("title")).put("details", "")
                .put("is_all_day", true).put("completed_at", if (item.optBoolean("completed")) updatedAt else JSONObject.NULL)
                .put("updated_at", updatedAt).put("recurrence", JSONObject()))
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
                .put("duration_seconds", seconds).put("session_kind", "focus"))
        }
        deletePlannerRows(session, deletedIds)
        upsert("planner_entries", taskRows)
        upsert("study_sessions", sessionRows)
        val remoteTasks = requestArray("planner_entries?select=id,title,details,completed_at,updated_at&owner_id=eq.${session.userId}")
        val remoteSessions = requestArray("study_sessions?select=id,subject,duration_seconds,ended_at&owner_id=eq.${session.userId}")
        val taskMap = linkedMapOf<String, JSONObject>()
        for (i in 0 until remoteTasks.length()) {
            val item = remoteTasks.getJSONObject(i)
            val details = item.optString("details", "").trim()
            val metadata = runCatching { JSONObject(details.ifBlank { "{}" }) }.getOrDefault(JSONObject())
            if (metadata.optString("kind") != "calendar_event") {
                val updatedAt = runCatching { java.time.Instant.parse(item.optString("updated_at")).toEpochMilli() }.getOrDefault(0L)
                taskMap[item.getString("id")] = JSONObject().put("id", item.getString("id"))
                    .put("title", item.getString("title")).put("completed", !item.isNull("completed_at"))
                    .put("updatedAt", updatedAt)
            }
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

    suspend fun syncCalendarEvents(session: DigiHubSession, localEvents: JSONArray, deletedIds: List<String> = emptyList()): JSONArray = withContext(Dispatchers.IO) {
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
                if (code !in 200..299) throw IllegalStateException("خطای دریافت تقویم ($code): $body")
                return JSONArray(body)
            } finally { connection.disconnect() }
        }
        deletePlannerRows(session, deletedIds)
        val remoteBefore = requestArray("planner_entries?select=id,updated_at&owner_id=eq.${session.userId}")
        val remoteById = (0 until remoteBefore.length()).associateBy(
            { remoteBefore.getJSONObject(it).getString("id") },
            { remoteBefore.getJSONObject(it) }
        )
        if (localEvents.length() > 0) {
            val rows = JSONArray()
            for (i in 0 until localEvents.length()) {
                val item = localEvents.getJSONObject(i)
                val id = item.getString("id")
                val localUpdatedAt = item.optLong("updatedAt", 0L)
                val remoteUpdatedAt = remoteById[id]?.let { remote ->
                    runCatching { java.time.Instant.parse(remote.optString("updated_at")).toEpochMilli() }.getOrDefault(0L)
                } ?: Long.MIN_VALUE
                if (remoteById.containsKey(id) && localUpdatedAt < remoteUpdatedAt) continue
                val date = item.getString("dateKey")
                val start = java.time.LocalDate.parse(date).atTime(12, 0).atZone(java.time.ZoneId.systemDefault()).toOffsetDateTime().toString()
                rows.put(JSONObject().put("id", id).put("owner_id", session.userId)
                    .put("title", item.getString("title"))
                    .put("details", JSONObject().put("kind", "calendar_event").put("date", date).toString())
                    .put("starts_at", start).put("is_all_day", true)
                    .put("updated_at", java.time.Instant.ofEpochMilli(localUpdatedAt).toString())
                    .put("recurrence", JSONObject()))
            }
            val connection = (URL("$baseUrl/rest/v1/planner_entries?on_conflict=id").openConnection() as HttpURLConnection).apply {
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
                    throw IllegalStateException("خطای ذخیره تقویم ($code): $body")
                }
            } finally { connection.disconnect() }
        }
        val remote = requestArray("planner_entries?select=id,title,details,updated_at&owner_id=eq.${session.userId}")
        val merged = linkedMapOf<String, JSONObject>()
        for (i in 0 until remote.length()) {
            val item = remote.getJSONObject(i)
            val meta = runCatching { JSONObject(item.optString("details", "{}")) }.getOrDefault(JSONObject())
            if (meta.optString("kind") == "calendar_event" && meta.has("date")) {
                val updatedAt = runCatching { java.time.Instant.parse(item.optString("updated_at")).toEpochMilli() }.getOrDefault(0L)
                merged[item.getString("id")] = JSONObject().put("id", item.getString("id"))
                    .put("title", item.getString("title")).put("dateKey", meta.getString("date"))
                    .put("updatedAt", updatedAt)
            }
        }
        JSONArray(merged.values.toList())
    }

    suspend fun deletePlannerRows(session: DigiHubSession, ids: List<String>) = withContext(Dispatchers.IO) {
        if (ids.isEmpty()) return@withContext
        val encoded = ids.joinToString(",")
        val connection = (URL("$baseUrl/rest/v1/planner_entries?id=in.($encoded)&owner_id=eq.${session.userId}").openConnection() as HttpURLConnection).apply {
            requestMethod = "DELETE"; connectTimeout = 15000; readTimeout = 15000
            setRequestProperty("apikey", apiKey)
            setRequestProperty("Authorization", "Bearer ${session.accessToken}")
            setRequestProperty("Prefer", "return=minimal")
        }
        try {
            val code = connection.responseCode
            if (code !in 200..299) {
                val body = connection.errorStream?.bufferedReader()?.use { it.readText() }.orEmpty()
                throw IllegalStateException("خطای حذف داده ابری ($code): $body")
            }
        } finally { connection.disconnect() }
    }

}
