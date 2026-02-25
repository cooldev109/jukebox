package com.jukebox.player.data.entities

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "persisted_queue")
data class PersistedQueueItem(
    @PrimaryKey val id: String,
    val songId: String,
    val position: Int,
    val status: String,
    val songTitle: String,
    val songArtist: String,
    val songFileUrl: String,
    val songVideoUrl: String? = null,
    val songCoverUrl: String? = null,
    val userName: String? = null
)
