package com.jukebox.player.cache

import android.content.Context
import android.net.Uri
import android.util.Log
import com.jukebox.player.data.dao.CachedSongDao
import com.jukebox.player.data.entities.CachedSong
import com.jukebox.player.network.ApiClient
import com.jukebox.player.network.SongData
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

class MediaCacheManager(
    private val context: Context,
    private val apiClient: ApiClient,
    private val cachedSongDao: CachedSongDao,
    private val maxCacheSize: Long = 500L * 1024 * 1024 // 500MB default
) {
    private val cacheDir = File(context.filesDir, "music_cache")

    companion object {
        private const val TAG = "MediaCacheManager"
    }

    init {
        cacheDir.mkdirs()
    }

    suspend fun cacheSong(song: SongData, fileSize: Int = 0) {
        if (isCached(song.id)) return

        enforceMaxCacheSize(fileSize)

        val file = File(cacheDir, "${song.id}.media")
        val downloaded = apiClient.downloadFile(song.fileUrl, file)

        if (downloaded) {
            cachedSongDao.insert(
                CachedSong(
                    songId = song.id,
                    filePath = file.absolutePath,
                    fileSize = file.length().toInt(),
                    title = song.title,
                    artistName = song.artist?.name ?: "Unknown",
                    coverUrl = song.coverUrl,
                    cachedAt = System.currentTimeMillis()
                )
            )
            Log.i(TAG, "Cached song: ${song.title}")
        }
    }

    fun getCachedUri(songId: String): Uri? {
        val file = File(cacheDir, "${songId}.media")
        return if (file.exists()) Uri.fromFile(file) else null
    }

    fun isCached(songId: String): Boolean {
        return File(cacheDir, "${songId}.media").exists()
    }

    fun getCachedSongsSync(): List<CachedSong> {
        // Return from filesystem directly for sync access
        val files = cacheDir.listFiles() ?: return emptyList()
        return files.map { file ->
            CachedSong(
                songId = file.nameWithoutExtension,
                filePath = file.absolutePath,
                fileSize = file.length().toInt(),
                title = file.nameWithoutExtension,
                artistName = "Cached",
                cachedAt = file.lastModified()
            )
        }
    }

    suspend fun getCachedSongs(): List<CachedSong> {
        return cachedSongDao.getAll()
    }

    private suspend fun enforceMaxCacheSize(incomingSize: Int) {
        var currentSize = withContext(Dispatchers.IO) {
            cacheDir.listFiles()?.sumOf { it.length() } ?: 0
        }
        val target = maxCacheSize - incomingSize

        if (currentSize <= target) return

        val cached = cachedSongDao.getAllOrderByOldest()
        for (song in cached) {
            if (currentSize <= target) break
            val file = File(song.filePath)
            if (file.exists()) {
                currentSize -= file.length()
                file.delete()
            }
            cachedSongDao.delete(song.songId)
            Log.i(TAG, "Evicted cached song: ${song.title}")
        }
    }

    suspend fun preCachePopularSongs(count: Int = 15) {
        Log.i(TAG, "Pre-caching $count popular songs...")
        val popular = apiClient.getPopularSongs(count)
        for (song in popular) {
            try {
                cacheSong(song, song.duration * 1000) // Rough estimate
            } catch (e: Exception) {
                Log.w(TAG, "Failed to cache ${song.title}: ${e.message}")
            }
        }
        Log.i(TAG, "Pre-caching complete. ${cachedSongDao.count()} songs cached.")
    }
}
