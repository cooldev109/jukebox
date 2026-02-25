package com.jukebox.player.data.dao

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import com.jukebox.player.data.entities.CachedSong

@Dao
interface CachedSongDao {
    @Query("SELECT * FROM cached_songs ORDER BY cachedAt DESC")
    suspend fun getAll(): List<CachedSong>

    @Query("SELECT * FROM cached_songs ORDER BY cachedAt ASC")
    suspend fun getAllOrderByOldest(): List<CachedSong>

    @Query("SELECT * FROM cached_songs WHERE songId = :songId")
    suspend fun getBySongId(songId: String): CachedSong?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insert(cachedSong: CachedSong)

    @Query("DELETE FROM cached_songs WHERE songId = :songId")
    suspend fun delete(songId: String)

    @Query("SELECT COUNT(*) FROM cached_songs")
    suspend fun count(): Int
}
