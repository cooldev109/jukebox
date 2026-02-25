package com.jukebox.player.queue

import com.jukebox.player.data.dao.QueueDao
import com.jukebox.player.data.entities.PersistedQueueItem
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class QueueRepository(private val queueDao: QueueDao) {

    private val scope = CoroutineScope(Dispatchers.IO)

    fun saveQueueAsync(items: List<PersistedQueueItem>) {
        scope.launch {
            queueDao.clearAll()
            queueDao.insertAll(items)
        }
    }

    suspend fun getPersistedQueue(): List<PersistedQueueItem> {
        return queueDao.getActiveQueue()
    }

    suspend fun updateItemStatus(id: String, status: String) {
        queueDao.updateStatus(id, status)
    }

    suspend fun clearQueue() {
        queueDao.clearAll()
    }
}
