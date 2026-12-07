package com.example.apptaichinh.data.db

import android.content.Context
import androidx.room.RoomDatabase

/** Bản baseline: SQLite thường của Android, file CSDL lưu dạng rõ (không mã hóa). */
typealias PlatformSQLiteDatabase = android.database.sqlite.SQLiteDatabase

abstract class PlatformOpenHelper(context: Context, name: String, version: Int) :
    android.database.sqlite.SQLiteOpenHelper(context, name, null, version)

object FlavorDb {
    const val ENCRYPTED = false
    fun <T : RoomDatabase> configureRoom(context: Context, builder: RoomDatabase.Builder<T>): RoomDatabase.Builder<T> = builder
}
