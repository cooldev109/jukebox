package com.jukebox.player.ui

import android.content.Intent
import android.graphics.Bitmap
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.View
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import coil.load
import com.google.zxing.BarcodeFormat
import com.google.zxing.MultiFormatWriter
import com.jukebox.player.JukeboxApplication
import com.jukebox.player.cache.MediaCacheManager
import com.jukebox.player.databinding.ActivityMainBinding
import com.jukebox.player.network.ApiClient
import com.jukebox.player.network.HeartbeatService
import com.jukebox.player.network.QueueItemData
import com.jukebox.player.network.SocketEventListener
import com.jukebox.player.network.SocketManager
import com.jukebox.player.player.JukeboxPlayer
import com.jukebox.player.player.PlaybackService
import com.jukebox.player.queue.QueueManager
import com.jukebox.player.queue.QueueRepository
import com.jukebox.player.util.NetworkMonitor
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.launch

class MainActivity : AppCompatActivity(), SocketEventListener {

    private lateinit var binding: ActivityMainBinding
    private lateinit var socketManager: SocketManager
    private lateinit var apiClient: ApiClient
    private lateinit var queueManager: QueueManager
    private lateinit var jukeboxPlayer: JukeboxPlayer
    private lateinit var cacheManager: MediaCacheManager
    private lateinit var heartbeatService: HeartbeatService
    private lateinit var networkMonitor: NetworkMonitor

    private val progressHandler = Handler(Looper.getMainLooper())
    private var serverUrl = ""
    private var machineApiKey = ""
    private var machineId = ""

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)

        serverUrl = intent.getStringExtra("server_url") ?: ""
        machineApiKey = intent.getStringExtra("machine_api_key") ?: ""

        if (serverUrl.isBlank() || machineApiKey.isBlank()) {
            startActivity(Intent(this, SetupActivity::class.java))
            finish()
            return
        }

        machineId = machineApiKey // Use API key as machine identifier

        initializeComponents()
        startPlaybackService()
        connectToServer()
        startProgressUpdater()
        loadMachineInfo()
        generateQrCode()
    }

    private fun initializeComponents() {
        val db = JukeboxApplication.instance.database

        apiClient = ApiClient(serverUrl, machineApiKey)

        socketManager = SocketManager(serverUrl, machineId, machineApiKey)
        socketManager.addListener(this)

        val queueRepository = QueueRepository(db.queueDao())
        queueManager = QueueManager(queueRepository)

        cacheManager = MediaCacheManager(this, apiClient, db.cachedSongDao())

        jukeboxPlayer = JukeboxPlayer(this, socketManager, cacheManager, queueManager)
        jukeboxPlayer.initialize(binding.playerView)

        jukeboxPlayer.onSongChanged = { item ->
            runOnUiThread { updateNowPlaying(item) }
        }

        jukeboxPlayer.onQueueExhausted = {
            runOnUiThread { showIdleScreen() }
        }

        heartbeatService = HeartbeatService(
            socketManager,
            getCurrentSong = { queueManager.currentItem?.song?.title },
            getQueueLength = { queueManager.queue.value.size }
        )

        networkMonitor = NetworkMonitor(this)

        // Observe network state
        lifecycleScope.launch {
            networkMonitor.isConnected.collectLatest { isOnline ->
                runOnUiThread {
                    binding.offlineIndicator.visibility =
                        if (isOnline) View.GONE else View.VISIBLE
                }
            }
        }

        // Observe queue changes
        lifecycleScope.launch {
            queueManager.queue.collectLatest { queue ->
                runOnUiThread { updateQueuePreview(queue) }
            }
        }

        // Pre-cache popular songs in background
        lifecycleScope.launch {
            try {
                cacheManager.preCachePopularSongs(15)
            } catch (e: Exception) {
                // Non-critical, log and continue
            }
        }
    }

    private fun connectToServer() {
        socketManager.connect()
        heartbeatService.start(lifecycleScope)

        // Load persisted queue for recovery
        lifecycleScope.launch {
            val persisted = queueManager.loadPersistedQueue()
            if (persisted.isNotEmpty() && queueManager.currentItem == null) {
                jukeboxPlayer.playNextInQueue()
            }
        }
    }

    private fun loadMachineInfo() {
        lifecycleScope.launch {
            val info = apiClient.getMachineInfo(machineId)
            if (info != null) {
                runOnUiThread {
                    binding.venueNameText.text = "🎵 ${info.venue.name}"
                }
            }
        }
    }

    private fun generateQrCode() {
        try {
            val url = "$serverUrl/jukebox/$machineId"
            val writer = MultiFormatWriter()
            val bitMatrix = writer.encode(url, BarcodeFormat.QR_CODE, 240, 240)
            val width = bitMatrix.width
            val height = bitMatrix.height
            val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.RGB_565)
            for (x in 0 until width) {
                for (y in 0 until height) {
                    bitmap.setPixel(x, y, if (bitMatrix[x, y]) 0xFF000000.toInt() else 0xFFFFFFFF.toInt())
                }
            }
            binding.qrCodeImage.setImageBitmap(bitmap)
        } catch (e: Exception) {
            // QR generation failed, hide the container
            binding.qrCodeContainer.visibility = View.GONE
        }
    }

    private fun startPlaybackService() {
        val intent = Intent(this, PlaybackService::class.java)
        startService(intent)
    }

    private fun updateNowPlaying(item: QueueItemData?) {
        if (item != null) {
            val artistName = item.song.artist?.name ?: "Unknown Artist"
            binding.nowPlayingTitle.text = "${item.song.title} - $artistName"
            binding.idleMessage.visibility = View.GONE
            binding.playerView.visibility = View.VISIBLE

            // Show cover art if no video
            if (item.song.videoUrl == null && item.song.coverUrl != null) {
                binding.coverArtView.visibility = View.VISIBLE
                binding.coverArtView.load(item.song.coverUrl)
                binding.playerView.visibility = View.GONE
            } else {
                binding.coverArtView.visibility = View.GONE
                binding.playerView.visibility = View.VISIBLE
            }
        } else {
            binding.nowPlayingTitle.text = "Playing from cache..."
            binding.coverArtView.visibility = View.GONE
        }
    }

    private fun updateQueuePreview(queue: List<QueueItemData>) {
        val waiting = queue.filter { it.status == "WAITING" }.sortedBy { it.position }
        if (waiting.isEmpty()) {
            binding.queuePreviewText.text = getString(com.jukebox.player.R.string.queue_empty)
        } else {
            val preview = waiting.take(3).mapIndexed { index, item ->
                val artist = item.song.artist?.name ?: ""
                "${index + 1}. \"${item.song.title}\" - $artist"
            }.joinToString("  │  ")
            val more = if (waiting.size > 3) "  │  ${waiting.size - 3} more" else ""
            binding.queuePreviewText.text = "$preview$more"
        }
    }

    private fun showIdleScreen() {
        binding.idleMessage.visibility = View.VISIBLE
        binding.playerView.visibility = View.GONE
        binding.coverArtView.visibility = View.GONE
        binding.nowPlayingTitle.text = getString(com.jukebox.player.R.string.queue_empty)
        binding.nowPlayingTime.text = ""
        binding.progressBar.progress = 0
    }

    private fun startProgressUpdater() {
        progressHandler.post(object : Runnable {
            override fun run() {
                if (jukeboxPlayer.isPlaying()) {
                    val position = jukeboxPlayer.getCurrentPosition()
                    val duration = jukeboxPlayer.getDuration()
                    if (duration > 0) {
                        binding.progressBar.progress = ((position * 1000) / duration).toInt()
                        binding.nowPlayingTime.text = "${formatTime(position)} / ${formatTime(duration)}"
                    }
                }
                progressHandler.postDelayed(this, 1000)
            }
        })
    }

    private fun formatTime(ms: Long): String {
        val totalSeconds = ms / 1000
        val minutes = totalSeconds / 60
        val seconds = totalSeconds % 60
        return "%d:%02d".format(minutes, seconds)
    }

    // SocketEventListener implementation
    override fun onConnected() {
        runOnUiThread {
            binding.offlineIndicator.visibility = View.GONE
        }
    }

    override fun onDisconnected() {
        runOnUiThread {
            binding.offlineIndicator.visibility = View.VISIBLE
        }
    }

    override fun onQueueUpdated(queue: List<QueueItemData>) {
        queueManager.updateQueue(queue)
        // If nothing is playing, start
        if (queueManager.currentItem == null && !jukeboxPlayer.isPlaying()) {
            jukeboxPlayer.playNextInQueue()
        }
    }

    override fun onPlayNext(item: QueueItemData) {
        jukeboxPlayer.playItem(item)
    }

    override fun onQueueEmpty() {
        // Let current song finish, then player will handle it
    }

    override fun onError(message: String) {
        // Could show a toast or log
    }

    override fun onDestroy() {
        progressHandler.removeCallbacksAndMessages(null)
        heartbeatService.stop()
        jukeboxPlayer.release()
        socketManager.removeListener(this)
        socketManager.disconnect()
        super.onDestroy()
    }
}
