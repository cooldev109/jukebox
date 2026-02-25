package com.jukebox.player.data

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import com.jukebox.player.data.dao.CachedSongDao
import com.jukebox.player.data.dao.ConfigDao
import com.jukebox.player.data.dao.QueueDao
import com.jukebox.player.data.entities.AppConfig
import com.jukebox.player.data.entities.CachedSong
import com.jukebox.player.data.entities.PersistedQueueItem

@Database(
    entities = [CachedSong::class, PersistedQueueItem::class, AppConfig::class],
    version = 1,
    exportSchema = false
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun cachedSongDao(): CachedSongDao
    abstract fun queueDao(): QueueDao
    abstract fun configDao(): ConfigDao

    companion object {
        @Volatile
        private var INSTANCE: AppDatabase? = null

        fun getInstance(context: Context): AppDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "jukebox_player_db"
                ).build()
                INSTANCE = instance
                instance
            }
        }
    }
}
