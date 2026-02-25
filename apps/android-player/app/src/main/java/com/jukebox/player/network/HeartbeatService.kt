package com.jukebox.player.network

import android.util.Log
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

class HeartbeatService(
    private val socketManager: SocketManager,
    private val getCurrentSong: () -> String?,
    private val getQueueLength: () -> Int
) {
    private var heartbeatJob: Job? = null

    companion object {
        private const val TAG = "HeartbeatService"
        private const val HEARTBEAT_INTERVAL_MS = 30_000L
    }

    fun start(scope: CoroutineScope) {
        stop()
        heartbeatJob = scope.launch {
            Log.i(TAG, "Heartbeat service started")
            while (isActive) {
                try {
                    if (socketManager.isConnected) {
                        socketManager.emitStatus(
                            currentSong = getCurrentSong(),
                            queueLength = getQueueLength()
                        )
                    }
                } catch (e: Exception) {
                    Log.e(TAG, "Heartbeat error", e)
                }
                delay(HEARTBEAT_INTERVAL_MS)
            }
        }
    }

    fun stop() {
        heartbeatJob?.cancel()
        heartbeatJob = null
    }
}
