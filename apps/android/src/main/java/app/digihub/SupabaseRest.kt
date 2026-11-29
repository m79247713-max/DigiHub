package app.digihub

import android.content.Context
import java.net.HttpURLConnection
import java.net.URL
import org.json.JSONObject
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
}
