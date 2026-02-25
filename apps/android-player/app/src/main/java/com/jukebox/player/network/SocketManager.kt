package com.jukebox.player.network

import android.util.Log
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import io.socket.client.IO
import io.socket.client.Socket
import org.json.JSONObject
import java.net.URI

data class QueueItemData(
    val id: String,
    val position: Int,
    val status: String,
    val isSkipQueue: Boolean = false,
    val song: SongData,
    val user: UserData? = null
)

data class SongData(
    val id: String,
    val title: String,
    val fileUrl: String,
    val videoUrl: String? = null,
    val coverUrl: String? = null,
    val duration: Int = 0,
    val artist: ArtistData? = null
)

data class ArtistData(
    val id: String,
    val name: String,
    val imageUrl: String? = null
)

data class UserData(
    val id: String,
    val name: String
)

interface SocketEventListener {
    fun onConnected()
    fun onDisconnected()
    fun onQueueUpdated(queue: List<QueueItemData>)
    fun onPlayNext(item: QueueItemData)
    fun onQueueEmpty()
    fun onError(message: String)
}

class SocketManager(
    private val serverUrl: String,
    private val machineId: String,
    private val machineApiKey: String
) {
    private var socket: Socket? = null
    private val listeners = mutableListOf<SocketEventListener>()
    private val gson = Gson()

    companion object {
        private const val TAG = "SocketManager"
    }

    fun addListener(listener: SocketEventListener) {
        listeners.add(listener)
    }

    fun removeListener(listener: SocketEventListener) {
        listeners.remove(listener)
    }

    val isConnected: Boolean
        get() = socket?.connected() == true

    fun connect() {
        try {
            val opts = IO.Options().apply {
                forceNew = true
                reconnection = true
                reconnectionAttempts = Int.MAX_VALUE
                reconnectionDelay = 1000
                reconnectionDelayMax = 30000
                auth = mapOf(
                    "token" to machineApiKey,
                    "machineId" to machineId
                )
            }

            socket = IO.socket(URI.create(serverUrl), opts).apply {
                on(Socket.EVENT_CONNECT) {
                    Log.i(TAG, "Connected to server")
                    listeners.forEach { it.onConnected() }
                    // Request current queue on connect/reconnect
                    emit("player:request-queue", JSONObject().put("machineId", machineId))
                }

                on(Socket.EVENT_DISCONNECT) {
                    Log.w(TAG, "Disconnected from server")
                    listeners.forEach { it.onDisconnected() }
                }

                on(Socket.EVENT_CONNECT_ERROR) { args ->
                    val error = args.firstOrNull()?.toString() ?: "Unknown error"
                    Log.e(TAG, "Connection error: $error")
                    listeners.forEach { it.onError("Connection error: $error") }
                }

                on("queue:updated") { args ->
                    try {
                        val data = args[0] as JSONObject
                        val queueJson = data.getJSONArray("queue").toString()
                        val type = object : TypeToken<List<QueueItemData>>() {}.type
                        val queue: List<QueueItemData> = gson.fromJson(queueJson, type)
                        listeners.forEach { it.onQueueUpdated(queue) }
                    } catch (e: Exception) {
                        Log.e(TAG, "Error parsing queue update", e)
                    }
                }

                on("player:play-next") { args ->
                    try {
                        val data = args[0] as JSONObject
                        val item: QueueItemData = gson.fromJson(data.toString(), QueueItemData::class.java)
                        listeners.forEach { it.onPlayNext(item) }
                    } catch (e: Exception) {
                        Log.e(TAG, "Error parsing play-next", e)
                    }
                }

                on("player:queue-empty") {
                    listeners.forEach { it.onQueueEmpty() }
                }

                connect()
            }

            Log.i(TAG, "Connecting to $serverUrl for machine $machineId")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to create socket", e)
            listeners.forEach { it.onError("Failed to connect: ${e.message}") }
        }
    }

    fun disconnect() {
        socket?.disconnect()
        socket?.off()
        socket = null
    }

    fun emitSongStarted(queueItemId: String) {
        socket?.emit("player:song-started", JSONObject().apply {
            put("queueItemId", queueItemId)
        })
    }

    fun emitSongFinished(queueItemId: String) {
        socket?.emit("player:song-finished", JSONObject().apply {
            put("queueItemId", queueItemId)
        })
    }

    fun emitStatus(currentSong: String?, queueLength: Int) {
        socket?.emit("player:status", JSONObject().apply {
            put("machineId", machineId)
            put("currentSong", currentSong ?: JSONObject.NULL)
            put("queueLength", queueLength)
        })
    }

    fun emitError(error: String, queueItemId: String? = null) {
        socket?.emit("player:error", JSONObject().apply {
            put("error", error)
            put("queueItemId", queueItemId ?: JSONObject.NULL)
        })
    }

    fun requestQueue() {
        socket?.emit("player:request-queue", JSONObject().put("machineId", machineId))
    }
}
