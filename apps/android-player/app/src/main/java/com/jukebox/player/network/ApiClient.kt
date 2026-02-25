package com.jukebox.player.network

import android.util.Log
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.TimeUnit

class ApiClient(
    private val serverUrl: String,
    private val apiKey: String
) {
    private val client = OkHttpClient.Builder()
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(60, TimeUnit.SECONDS)
        .writeTimeout(60, TimeUnit.SECONDS)
        .build()

    private val gson = Gson()

    companion object {
        private const val TAG = "ApiClient"
    }

    suspend fun downloadFile(url: String, destination: File): Boolean = withContext(Dispatchers.IO) {
        try {
            val request = Request.Builder()
                .url(url)
                .header("Authorization", "Bearer $apiKey")
                .build()

            val response = client.newCall(request).execute()
            if (!response.isSuccessful) {
                Log.e(TAG, "Download failed: ${response.code}")
                return@withContext false
            }

            response.body?.byteStream()?.use { input ->
                FileOutputStream(destination).use { output ->
                    input.copyTo(output)
                }
            }

            Log.i(TAG, "Downloaded ${destination.name} (${destination.length()} bytes)")
            true
        } catch (e: Exception) {
            Log.e(TAG, "Download error: ${e.message}", e)
            false
        }
    }

    suspend fun getPopularSongs(count: Int): List<SongData> = withContext(Dispatchers.IO) {
        try {
            val request = Request.Builder()
                .url("$serverUrl/api/songs?perPage=$count&sortBy=popular")
                .header("Authorization", "Bearer $apiKey")
                .build()

            val response = client.newCall(request).execute()
            if (!response.isSuccessful) return@withContext emptyList()

            val body = response.body?.string() ?: return@withContext emptyList()
            val jsonObj = gson.fromJson(body, Map::class.java)
            val dataJson = gson.toJson(jsonObj["data"])
            val type = object : TypeToken<List<SongData>>() {}.type
            gson.fromJson<List<SongData>>(dataJson, type) ?: emptyList()
        } catch (e: Exception) {
            Log.e(TAG, "Failed to fetch popular songs", e)
            emptyList()
        }
    }

    suspend fun getMachineInfo(machineId: String): MachineInfo? = withContext(Dispatchers.IO) {
        try {
            val request = Request.Builder()
                .url("$serverUrl/api/machines/$machineId/info")
                .build()

            val response = client.newCall(request).execute()
            if (!response.isSuccessful) return@withContext null

            val body = response.body?.string() ?: return@withContext null
            val jsonObj = gson.fromJson(body, Map::class.java)
            val dataJson = gson.toJson(jsonObj["data"])
            gson.fromJson(dataJson, MachineInfo::class.java)
        } catch (e: Exception) {
            Log.e(TAG, "Failed to fetch machine info", e)
            null
        }
    }
}

data class MachineInfo(
    val id: String,
    val name: String,
    val status: String,
    val venue: VenueInfo
)

data class VenueInfo(
    val id: String,
    val name: String,
    val city: String?,
    val state: String?
)
