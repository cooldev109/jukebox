package com.jukebox.player.queue

import android.util.Log
import com.jukebox.player.data.entities.PersistedQueueItem
import com.jukebox.player.network.QueueItemData
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

class QueueManager(
    private val queueRepository: QueueRepository
) {
    var currentItem: QueueItemData? = null
        private set

    private val _queue = MutableStateFlow<List<QueueItemData>>(emptyList())
    val queue: StateFlow<List<QueueItemData>> = _queue

    companion object {
        private const val TAG = "QueueManager"
    }

    fun updateQueue(items: List<QueueItemData>) {
        _queue.value = items.sortedBy { it.position }
        Log.i(TAG, "Queue updated: ${items.size} items")
        // Persist to Room DB for offline recovery
        queueRepository.saveQueueAsync(items.map { it.toPersisted() })
    }

    fun getNextItem(): QueueItemData? {
        val waiting = _queue.value
            .filter { it.status == "WAITING" }
            .sortedBy { it.position }
        currentItem = waiting.firstOrNull()
        return currentItem
    }

    fun advanceQueue() {
        currentItem?.let { current ->
            _queue.value = _queue.value.map {
                if (it.id == current.id) it.copy(status = "PLAYED") else it
            }
            currentItem = null
        }
    }

    suspend fun loadPersistedQueue(): List<QueueItemData> {
        val persisted = queueRepository.getPersistedQueue()
        val items = persisted.map { it.toQueueItemData() }
        _queue.value = items
        return items
    }

    fun getWaitingItems(): List<QueueItemData> {
        return _queue.value
            .filter { it.status == "WAITING" }
            .sortedBy { it.position }
    }

    private fun QueueItemData.toPersisted() = PersistedQueueItem(
        id = id,
        songId = song.id,
        position = position,
        status = status,
        songTitle = song.title,
        songArtist = song.artist?.name ?: "Unknown",
        songFileUrl = song.fileUrl,
        songVideoUrl = song.videoUrl,
        songCoverUrl = song.coverUrl,
        userName = user?.name
    )

    private fun PersistedQueueItem.toQueueItemData() = QueueItemData(
        id = id,
        position = position,
        status = status,
        song = com.jukebox.player.network.SongData(
            id = songId,
            title = songTitle,
            fileUrl = songFileUrl,
            videoUrl = songVideoUrl,
            coverUrl = songCoverUrl,
            artist = com.jukebox.player.network.ArtistData(
                id = "",
                name = songArtist
            )
        ),
        user = userName?.let {
            com.jukebox.player.network.UserData(id = "", name = it)
        }
    )
}
