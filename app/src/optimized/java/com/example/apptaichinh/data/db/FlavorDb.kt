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

    @Volatile private var loaded = false

    /** Nạp thư viện native, lấy passphrase, chuyển CSDL rõ cũ (nếu có) sang dạng mã hóa. */
    fun prepare(context: Context, name: String): ByteArray {
        if (!loaded) synchronized(this) { if (!loaded) { System.loadLibrary("sqlcipher"); loaded = true } }
        val pass = DbKeyManager.passphrase(context.applicationContext)
        PlainDbMigrator.migrateIfNeeded(context.applicationContext.getDatabasePath(name), pass)
        return pass.toByteArray(Charsets.UTF_8)
    }

    fun <T : RoomDatabase> configureRoom(context: Context, builder: RoomDatabase.Builder<T>): RoomDatabase.Builder<T> =
        builder.openHelperFactory(SupportOpenHelperFactory(prepare(context, "finance_app.db")))
}
