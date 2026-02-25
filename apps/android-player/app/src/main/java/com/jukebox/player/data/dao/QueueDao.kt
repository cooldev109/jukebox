package com.jukebox.player.data.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.jukebox.player.data.entities.PersistedQueueItem

@Dao
interface QueueDao {
    @Query("SELECT * FROM persisted_queue WHERE status IN ('WAITING', 'PLAYING') ORDER BY position ASC")
    suspend fun getActiveQueue(): List<PersistedQueueItem>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(items: List<PersistedQueueItem>)

    @Query("DELETE FROM persisted_queue")
    suspend fun clearAll()

    @Query("UPDATE persisted_queue SET status = :status WHERE id = :id")
    suspend fun updateStatus(id: String, status: String)
}
