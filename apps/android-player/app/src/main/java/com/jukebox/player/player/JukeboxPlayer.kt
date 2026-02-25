package com.jukebox.player.player

import android.content.Context
import android.net.Uri
import android.util.Log
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView
import com.jukebox.player.cache.MediaCacheManager
import com.jukebox.player.network.QueueItemData
import com.jukebox.player.network.SocketManager
import com.jukebox.player.queue.QueueManager

class JukeboxPlayer(
    private val context: Context,
    private val socketManager: SocketManager,
    private val cacheManager: MediaCacheManager,
    private val queueManager: QueueManager
) {
    private var exoPlayer: ExoPlayer? = null
    private var currentQueueItem: QueueItemData? = null
    private var isPlayingOffline = false

    var onSongChanged: ((QueueItemData?) -> Unit)? = null
    var onPlaybackStateChanged: ((Boolean) -> Unit)? = null
    var onProgressChanged: ((Long, Long) -> Unit)? = null
    var onQueueExhausted: (() -> Unit)? = null

    companion object {
        private const val TAG = "JukeboxPlayer"
    }

    fun initialize(playerView: PlayerView) {
        exoPlayer = ExoPlayer.Builder(context)
            .setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(C.USAGE_MEDIA)
                    .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
                    .build(),
                true // handleAudioFocus
            )
            .build().apply {
                addListener(playerListener)
                playerView.player = this
            }
    }

    fun playItem(queueItem: QueueItemData) {
        currentQueueItem = queueItem
        isPlayingOffline = false

        val cachedUri = cacheManager.getCachedUri(queueItem.song.id)
        val mediaUri = cachedUri ?: Uri.parse(
            if (queueItem.song.videoUrl != null) queueItem.song.videoUrl
            else queueItem.song.fileUrl
        )

        val artistName = queueItem.song.artist?.name ?: "Unknown Artist"

        val mediaItem = MediaItem.Builder()
            .setUri(mediaUri)
            .setMediaMetadata(
                MediaMetadata.Builder()
                    .setTitle(queueItem.song.title)
                    .setArtist(artistName)
                    .setArtworkUri(
                        queueItem.song.coverUrl?.let { Uri.parse(it) }
                    )
                    .build()
            )
            .build()

        exoPlayer?.apply {
            setMediaItem(mediaItem)
            prepare()
            play()
        }

        socketManager.emitSongStarted(queueItem.id)
        onSongChanged?.invoke(queueItem)
        Log.i(TAG, "Playing: ${queueItem.song.title} by $artistName")
    }

    fun playNextInQueue() {
        val next = queueManager.getNextItem()
        if (next != null) {
            playItem(next)
        } else {
            playOfflineRandom()
        }
    }

    private fun playOfflineRandom() {
        val cachedSongs = cacheManager.getCachedSongsSync()
        if (cachedSongs.isNotEmpty()) {
            val randomSong = cachedSongs.random()
            isPlayingOffline = true
            currentQueueItem = null

            val mediaItem = MediaItem.Builder()
                .setUri(Uri.parse(randomSong.filePath))
                .setMediaMetadata(
                    MediaMetadata.Builder()
                        .setTitle(randomSong.title)
                        .setArtist(randomSong.artistName)
                        .build()
                )
                .build()

            exoPlayer?.apply {
                setMediaItem(mediaItem)
                prepare()
                play()
            }

            onSongChanged?.invoke(null) // Signal offline playback
            Log.i(TAG, "Playing offline: ${randomSong.title}")
        } else {
            onQueueExhausted?.invoke()
            Log.i(TAG, "No songs available (queue empty, no cache)")
        }
    }

    private val playerListener = object : Player.Listener {
        override fun onPlaybackStateChanged(state: Int) {
            when (state) {
                Player.STATE_ENDED -> {
                    if (!isPlayingOffline && currentQueueItem != null) {
                        socketManager.emitSongFinished(currentQueueItem!!.id)
                    }
                    queueManager.advanceQueue()
                    playNextInQueue()
                }
                Player.STATE_READY -> {
                    onPlaybackStateChanged?.invoke(true)
                }
                Player.STATE_BUFFERING -> {
                    // Buffering
                }
                Player.STATE_IDLE -> {
                    onPlaybackStateChanged?.invoke(false)
                }
            }
        }

        override fun onPlayerError(error: PlaybackException) {
            Log.e(TAG, "Playback error: ${error.message}", error)
            if (!isPlayingOffline && currentQueueItem != null) {
                socketManager.emitError(
                    error.message ?: "Playback error",
                    currentQueueItem?.id
                )
            }
            queueManager.advanceQueue()
            playNextInQueue()
        }
    }

    fun getCurrentPosition(): Long = exoPlayer?.currentPosition ?: 0
    fun getDuration(): Long = exoPlayer?.duration ?: 0
    fun isPlaying(): Boolean = exoPlayer?.isPlaying == true

    fun release() {
        exoPlayer?.removeListener(playerListener)
        exoPlayer?.release()
        exoPlayer = null
    }
}
