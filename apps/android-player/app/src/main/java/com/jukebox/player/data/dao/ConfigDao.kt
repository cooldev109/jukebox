package com.jukebox.player.data.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.jukebox.player.data.entities.AppConfig

@Dao
interface ConfigDao {
    @Query("SELECT value FROM app_config WHERE `key` = :key")
    suspend fun getValue(key: String): String?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun setValue(config: AppConfig)

    @Query("DELETE FROM app_config WHERE `key` = :key")
    suspend fun deleteKey(key: String)
}
