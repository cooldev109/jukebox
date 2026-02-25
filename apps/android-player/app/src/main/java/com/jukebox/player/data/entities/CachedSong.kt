package com.jukebox.player.data.entities

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "cached_songs")
data class CachedSong(
    @PrimaryKey val songId: String,
    val filePath: String,
    val fileSize: Int,
    val title: String,
    val artistName: String,
    val coverUrl: String? = null,
    val cachedAt: Long = System.currentTimeMillis()
)
