package com.example.apptaichinh.data.db

import java.io.File

/**
 * Chuyển file CSDL sang SQLCipher dùng khóa raw (`x'<64 hex>'`) bằng sqlcipher_export:
 *  - từ dạng rõ (bản cũ chưa mã hóa), nhận diện qua 16 byte đầu "SQLite format 3\0";
 *  - từ dạng đã mã hóa bằng passphrase (bản 9ee1c6e: SQLCipher chạy PBKDF2 256.000 vòng mỗi lần mở).
 * Không dùng PRAGMA rekey vì CSDL của Room chạy ở chế độ WAL.
 */
object PlainDbMigrator {
    private val PLAIN_HEADER = "SQLite format 3\u0000".toByteArray(Charsets.US_ASCII)

    fun isPlaintext(file: File): Boolean {
        if (!file.exists() || file.length() < 16) return false
        val head = ByteArray(16)
        file.inputStream().use { if (it.read(head) != 16) return false }
        return head.contentEquals(PLAIN_HEADER)
    }

    /** [openPassword]: "" cho file dạng rõ, passphrase cũ cho file mã hóa bằng PBKDF2. [rawKey]: chuỗi x'...'. */
    fun export(file: File, openPassword: String, rawKey: String) {
        val tmp = File(file.parentFile, file.name + ".enc-tmp")
        tmp.delete()
        val db = net.zetetic.database.sqlcipher.SQLiteDatabase.openOrCreateDatabase(file, openPassword, null, null)
        try {
            val version = db.version
            db.rawExecSQL("ATTACH DATABASE '${tmp.absolutePath}' AS encrypted KEY \"$rawKey\"")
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
