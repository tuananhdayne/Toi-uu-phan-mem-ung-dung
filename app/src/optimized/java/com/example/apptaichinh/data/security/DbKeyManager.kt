package com.example.apptaichinh.data.security

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import java.security.KeyStore
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * Quản lý passphrase của CSDL theo mô hình bọc khóa (envelope):
 *  - KEK: khóa AES-256-GCM sinh trong Android Keystore (không bao giờ rời phần cứng/TEE, không xuất ra được).
 *  - DEK: passphrase ngẫu nhiên 256 bit, chỉ lưu dạng đã mã hóa bằng KEK trong SharedPreferences.
 * Kẻ có được bản sao file (sao lưu, root đọc /data) không có KEK nên không giải mã được CSDL.
 */
object DbKeyManager {
    private const val KEYSTORE = "AndroidKeyStore"
    private const val ALIAS = "finance_db_kek_v1"
    private const val PREFS = "db_key_store"
    private const val PREF_WRAPPED = "wrapped_passphrase"

    @Volatile private var cached: String? = null

    @Synchronized
    fun passphrase(context: Context): String {
        cached?.let { return it }
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val wrapped = prefs.getString(PREF_WRAPPED, null)
        val pass = if (wrapped != null) unwrap(wrapped) else {
            val raw = ByteArray(32).also { SecureRandom().nextBytes(it) }
            val hex = raw.joinToString("") { "%02x".format(it) }
            prefs.edit().putString(PREF_WRAPPED, wrap(hex)).commit()
            hex
        }
        cached = pass
        return pass
    }

    private fun kek(): SecretKey {
        val ks = KeyStore.getInstance(KEYSTORE).apply { load(null) }
        (ks.getKey(ALIAS, null) as? SecretKey)?.let { return it }
        val gen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KEYSTORE)
        gen.init(
            KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build()
        )
        return gen.generateKey()
    }

    private fun wrap(plain: String): String {
        val c = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, kek()) }
        val ct = c.doFinal(plain.toByteArray(Charsets.UTF_8))
        return Base64.encodeToString(c.iv + ct, Base64.NO_WRAP)
    }

    private fun unwrap(stored: String): String {
        val all = Base64.decode(stored, Base64.NO_WRAP)
        val c = Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.DECRYPT_MODE, kek(), GCMParameterSpec(128, all, 0, 12))
        return String(c.doFinal(all, 12, all.size - 12), Charsets.UTF_8)
    }
}
