package com.example.apptaichinh.data.db

import android.content.Context
import androidx.room.RoomDatabase
import com.example.apptaichinh.data.security.DbKeyManager
import net.zetetic.database.sqlcipher.SupportOpenHelperFactory

/**
 * B3 – Bản optimized: toàn bộ CSDL được mã hóa bằng SQLCipher (AES-256, trang 4 KB, HMAC-SHA512).
 * Passphrase ngẫu nhiên 256 bit, được bọc bởi khóa AES-GCM nằm trong Android Keystore ([DbKeyManager]).
 */
typealias PlatformSQLiteDatabase = net.zetetic.database.sqlcipher.SQLiteDatabase

abstract class PlatformOpenHelper(context: Context, name: String, version: Int) :
    net.zetetic.database.sqlcipher.SQLiteOpenHelper(
        context, name, FlavorDb.prepare(context, name), null, version, 0, null, null, false
    )

object FlavorDb {
    const val ENCRYPTED = true

    @Volatile private var key: ByteArray? = null
    private const val PREFS = "db_key_store"
    private const val PREF_RAW = "raw_key_v2"

    /**
     * Nạp thư viện native, lấy passphrase, chuyển CSDL cũ (dạng rõ hoặc khóa PBKDF2) sang khóa raw.
     * Passphrase đã là 256 bit ngẫu nhiên nên không cần PBKDF2 (chỉ có ích với mật khẩu người dùng nhập);
     * dùng khóa raw `x'<hex>'` để SQLCipher bỏ bước dẫn xuất khóa ở MỖI kết nối (Room + helper cùng mở file này).
     * Kết quả được nhớ trong tiến trình: chuyển đổi chỉ chạy một lần.
     */
    @Synchronized
    fun prepare(context: Context, name: String): ByteArray {
        // Trả bản sao: SupportOpenHelperFactory xóa trắng mảng passphrase sau khi mở
        key?.let { return it.copyOf() }
        System.loadLibrary("sqlcipher")
        val app = context.applicationContext
        val pass = DbKeyManager.passphrase(app)
        val raw = "x'$pass'"
        val file = app.getDatabasePath(name)
        val prefs = app.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        when {
            PlainDbMigrator.isPlaintext(file) -> PlainDbMigrator.export(file, "", raw)
            file.exists() && !prefs.getBoolean(PREF_RAW, false) -> PlainDbMigrator.export(file, pass, raw)
        }
        prefs.edit().putBoolean(PREF_RAW, true).commit()
        return raw.toByteArray(Charsets.UTF_8).also { key = it }.copyOf()
    }

    fun <T : RoomDatabase> configureRoom(context: Context, builder: RoomDatabase.Builder<T>): RoomDatabase.Builder<T> =
        builder.openHelperFactory(SupportOpenHelperFactory(prepare(context, "finance_app.db")))
}
