package com.example.apptaichinh.data.db

import java.io.File

/**
 * Chuyển file CSDL đang ở dạng rõ (tạo bởi bản cũ chưa mã hóa) sang SQLCipher bằng sqlcipher_export.
 * Nhận diện dạng rõ qua 16 byte đầu "SQLite format 3\0" (file SQLCipher có header ngẫu nhiên).
 */
object PlainDbMigrator {
    private val PLAIN_HEADER = "SQLite format 3\u0000".toByteArray(Charsets.US_ASCII)

    fun isPlaintext(file: File): Boolean {
        if (!file.exists() || file.length() < 16) return false
        val head = ByteArray(16)
        file.inputStream().use { if (it.read(head) != 16) return false }
        return head.contentEquals(PLAIN_HEADER)
    }

    fun migrateIfNeeded(file: File, passphrase: String) {
        if (!isPlaintext(file)) return
        val tmp = File(file.parentFile, file.name + ".enc-tmp")
        tmp.delete()
        val db = net.zetetic.database.sqlcipher.SQLiteDatabase.openOrCreateDatabase(file, "", null, null)
        try {
            val version = db.version
            db.rawExecSQL("ATTACH DATABASE '${tmp.absolutePath}' AS encrypted KEY '$passphrase'")
            db.rawExecSQL("SELECT sqlcipher_export('encrypted')")
            db.rawExecSQL("PRAGMA encrypted.user_version = $version")
            db.rawExecSQL("DETACH DATABASE encrypted")
        } finally {
            db.close()
        }
        listOf("-journal", "-wal", "-shm").forEach { File(file.path + it).delete() }
        if (!tmp.renameTo(file)) error("Không thay được file CSDL sau khi mã hóa")
    }
}
