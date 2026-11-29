package app.digihub

import android.content.Context
import android.util.Base64
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * Small Android-Keystore-backed token store. The AES key never leaves Android Keystore;
 * only authenticated ciphertext is written to app-private preferences.
 */
class SecureTokenStore(context: Context) {
    private val prefs = context.getSharedPreferences("digihub_auth_secure", Context.MODE_PRIVATE)
    private val alias = "digihub.supabase.session.v1"

    init {
        // One-time migration from the earlier plaintext preference file.
        val legacy = context.getSharedPreferences("digihub_auth", Context.MODE_PRIVATE)
        val oldAccess = legacy.getString("access_token", null)
        val oldRefresh = legacy.getString("refresh_token", null)
        if (!oldAccess.isNullOrBlank()) {
            if (prefs.getString("access_token", null) == null) {
                put("access_token", oldAccess)
                if (!oldRefresh.isNullOrBlank()) put("refresh_token", oldRefresh)
            }
            // Never leave the old plaintext copy behind, including when encrypted tokens already exist.
            legacy.edit().clear().apply()
        }
    }

    private fun secretKey(): SecretKey {
        val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (store.getKey(alias, null) as? SecretKey)?.let { return it }
        val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        generator.init(
            KeyGenParameterSpec.Builder(
                alias,
                KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
            )
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setRandomizedEncryptionRequired(true)
                .build()
        )
        return generator.generateKey()
    }

    fun put(name: String, value: String) {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, secretKey())
        val encrypted = cipher.doFinal(value.toByteArray(Charsets.UTF_8))
        val packed = cipher.iv + encrypted
        prefs.edit().putString(name, Base64.encodeToString(packed, Base64.NO_WRAP)).apply()
    }

    fun get(name: String): String? {
        val packedText = prefs.getString(name, null) ?: return null
        return runCatching {
            val packed = Base64.decode(packedText, Base64.NO_WRAP)
            require(packed.size > 12) { "Invalid encrypted session token" }
            val iv = packed.copyOfRange(0, 12)
            val ciphertext = packed.copyOfRange(12, packed.size)
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.DECRYPT_MODE, secretKey(), GCMParameterSpec(128, iv))
            String(cipher.doFinal(ciphertext), Charsets.UTF_8)
        }.getOrNull()
    }

    fun clear() {
        prefs.edit().clear().apply()
    }
}
