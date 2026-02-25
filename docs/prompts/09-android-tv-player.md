# Prompt 09 — Android TV Player App

## Context
The backend, PWA, and admin dashboard are all functional (prompts 01-08). Now build the Android TV app — the actual jukebox player that runs on an Android TV box, plays music/video, manages offline cache, and communicates with the backend via WebSocket.

## Prerequisites
- Prompts 01-05 completed (backend, WebSocket, queue engine)
- Android Studio installed
- Android TV device or emulator for testing

## Task
Build a Kotlin Android TV application that acts as the jukebox player: receives queue updates, plays audio/video, caches songs for offline playback, auto-recovers after power loss, and sends heartbeat to the backend.

## Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                  Android TV App                      │
│                                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────┐│
│  │ WebSocket    │  │ Queue        │  │ ExoPlayer  ││
│  │ Client       │←→│ Manager      │←→│ (Audio/    ││
│  │ (Socket.IO)  │  │              │  │  Video)    ││
│  └──────┬───────┘  └──────┬───────┘  └──────┬─────┘│
│         │                 │                  │      │
│  ┌──────▼───────┐  ┌──────▼───────┐  ┌──────▼─────┐│
│  │ Heartbeat    │  │ Room DB      │  │ Media      ││
│  │ Service      │  │ (Local DB)   │  │ Cache      ││
│  │ (30s ping)   │  │              │  │ (10-20     ││
│  └──────────────┘  └──────────────┘  │  songs)    ││
│                                      └────────────┘│
│  ┌─────────────────────────────────────────────────┐│
│  │              TV Display UI                       ││
│  │  Now Playing + Queue + QR Code + Venue Name      ││
│  └─────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────┘
```

## Project Setup

### Gradle Configuration
```kotlin
// apps/android-player/build.gradle.kts
plugins {
    id("com.android.application")
    id("kotlin-android")
    id("kotlin-kapt")
}

android {
    compileSdk = 34
    defaultConfig {
        applicationId = "com.jukebox.player"
        minSdk = 21  // Android TV minimum
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"
    }
    buildFeatures {
        viewBinding = true
    }
}

dependencies {
    // Media playback
    implementation("androidx.media3:media3-exoplayer:1.3.1")
    implementation("androidx.media3:media3-ui:1.3.1")
    implementation("androidx.media3:media3-session:1.3.1")

    // WebSocket (Socket.IO)
    implementation("io.socket:socket.io-client:2.1.0")

    // Local database
    implementation("androidx.room:room-runtime:2.6.1")
    implementation("androidx.room:room-ktx:2.6.1")
    kapt("androidx.room:room-compiler:2.6.1")

    // Networking
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("com.google.code.gson:gson:2.10.1")

    // Image loading (cover art)
    implementation("io.coil-kt:coil:2.6.0")

    // QR Code generation
    implementation("com.journeyapps:zxing-android-embedded:4.3.0")

    // Coroutines
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.0")

    // Leanback (Android TV UI toolkit)
    implementation("androidx.leanback:leanback:1.0.0")

    // Lifecycle
    implementation("androidx.lifecycle:lifecycle-viewmodel-ktx:2.7.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.7.0")
}
```

### Project Structure
```
apps/android-player/
├── src/main/
│   ├── java/com/jukebox/player/
│   │   ├── JukeboxApplication.kt       # Application class
│   │   ├── ui/
│   │   │   ├── MainActivity.kt          # Main TV activity
│   │   │   ├── PlayerFragment.kt        # Full-screen player
│   │   │   ├── QueueOverlayView.kt      # Queue sidebar overlay
│   │   │   └── SetupActivity.kt         # First-time setup (WiFi, machine ID)
│   │   ├── player/
│   │   │   ├── JukeboxPlayer.kt         # ExoPlayer wrapper
│   │   │   └── PlaybackService.kt       # Foreground service for playback
│   │   ├── network/
│   │   │   ├── SocketManager.kt         # Socket.IO connection
│   │   │   ├── ApiClient.kt             # REST API client
│   │   │   └── HeartbeatService.kt      # Background heartbeat
│   │   ├── queue/
│   │   │   ├── QueueManager.kt          # Queue state management
│   │   │   └── QueueRepository.kt       # Room DB operations
│   │   ├── cache/
│   │   │   ├── MediaCacheManager.kt     # Download and cache songs
│   │   │   └── CachePolicy.kt           # LRU cache eviction
│   │   ├── data/
│   │   │   ├── AppDatabase.kt           # Room database
│   │   │   ├── entities/                # Room entities
│   │   │   └── dao/                     # Room DAOs
│   │   └── util/
│   │       ├── BootReceiver.kt          # Auto-start on boot
│   │       └── NetworkMonitor.kt        # WiFi connectivity checker
│   ├── res/
│   │   ├── layout/
│   │   ├── values/
│   │   └── drawable/
│   └── AndroidManifest.xml
└── build.gradle.kts
```

## Core Components

### 1. Socket.IO Connection (`SocketManager.kt`)

```kotlin
class SocketManager(
    private val serverUrl: String,
    private val machineId: String,
    private val machineApiKey: String
) {
    private var socket: Socket? = null
    private val listeners = mutableListOf<SocketEventListener>()

    fun connect() {
        val opts = IO.Options().apply {
            auth = mapOf(
                "token" to machineApiKey,  // Machine auth token
                "machineId" to machineId
            )
            reconnection = true
            reconnectionAttempts = Int.MAX_VALUE  // Always reconnect
            reconnectionDelay = 1000
            reconnectionDelayMax = 30000
        }

        socket = IO.socket(serverUrl, opts).apply {
            on(Socket.EVENT_CONNECT) { onConnected() }
            on(Socket.EVENT_DISCONNECT) { onDisconnected() }
            on("player:play-next") { args -> onPlayNext(args) }
            on("queue:updated") { args -> onQueueUpdated(args) }
            on("player:queue-empty") { onQueueEmpty() }
            connect()
        }
    }

    private fun onConnected() {
        // Request current queue on connect/reconnect
        socket?.emit("player:request-queue", mapOf("machineId" to machineId))
    }

    fun emitSongStarted(queueItemId: String) {
        socket?.emit("player:song-started", mapOf("queueItemId" to queueItemId))
    }

    fun emitSongFinished(queueItemId: String) {
        socket?.emit("player:song-finished", mapOf("queueItemId" to queueItemId))
    }

    fun emitStatus(currentSong: String?, queueLength: Int) {
        socket?.emit("player:status", mapOf(
            "machineId" to machineId,
            "currentSong" to currentSong,
            "queueLength" to queueLength
        ))
    }

    fun emitError(error: String, queueItemId: String? = null) {
        socket?.emit("player:error", mapOf(
            "error" to error,
            "queueItemId" to queueItemId
        ))
    }
}
```

### 2. ExoPlayer Wrapper (`JukeboxPlayer.kt`)

```kotlin
class JukeboxPlayer(
    private val context: Context,
    private val socketManager: SocketManager,
    private val cacheManager: MediaCacheManager,
    private val queueManager: QueueManager
) {
    private var exoPlayer: ExoPlayer? = null

    fun initialize(playerView: PlayerView) {
        exoPlayer = ExoPlayer.Builder(context)
            .setAudioAttributes(AudioAttributes.Builder()
                .setUsage(C.USAGE_MEDIA)
                .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
                .build(), true)  // handleAudioFocus = true
            .build().apply {
                this@apply.addListener(playerListener)
                playerView.player = this
            }
    }

    fun playItem(queueItem: QueueItem) {
        val mediaUri = cacheManager.getCachedUri(queueItem.song.id)
            ?: Uri.parse(queueItem.song.fileUrl)  // Fallback to network

        val mediaItem = MediaItem.Builder()
            .setUri(mediaUri)
            .setMediaMetadata(MediaMetadata.Builder()
                .setTitle(queueItem.song.title)
                .setArtist(queueItem.song.artistName)
                .setArtworkUri(Uri.parse(queueItem.song.coverUrl))
                .build())
            .build()

        exoPlayer?.apply {
            setMediaItem(mediaItem)
            prepare()
            play()
        }

        // Notify backend that song started
        socketManager.emitSongStarted(queueItem.id)
    }

    private val playerListener = object : Player.Listener {
        override fun onPlaybackStateChanged(state: Int) {
            when (state) {
                Player.STATE_ENDED -> {
                    // Song finished → notify backend → play next
                    val currentItem = queueManager.currentItem
                    if (currentItem != null) {
                        socketManager.emitSongFinished(currentItem.id)
                    }
                    queueManager.advanceQueue()
                    playNextInQueue()
                }
                Player.STATE_IDLE -> {
                    // Error or no media — try next song or play offline cache
                }
            }
        }

        override fun onPlayerError(error: PlaybackException) {
            // Log error, notify backend, skip to next song
            socketManager.emitError(error.message ?: "Playback error",
                queueManager.currentItem?.id)
            queueManager.advanceQueue()
            playNextInQueue()
        }
    }

    fun playNextInQueue() {
        val next = queueManager.getNextItem()
        if (next != null) {
            playItem(next)
        } else {
            // Queue empty — play from offline cache (random selection)
            playOfflineRandom()
        }
    }

    private fun playOfflineRandom() {
        val cachedSongs = cacheManager.getCachedSongs()
        if (cachedSongs.isNotEmpty()) {
            val randomSong = cachedSongs.random()
            // Play cached song without notifying backend (it's filler music)
            val mediaItem = MediaItem.fromUri(cacheManager.getCachedUri(randomSong.id)!!)
            exoPlayer?.apply {
                setMediaItem(mediaItem)
                prepare()
                play()
            }
        }
        // If no cached songs, show idle screen
    }

    fun release() {
        exoPlayer?.release()
        exoPlayer = null
    }
}
```

### 3. Media Cache Manager (`MediaCacheManager.kt`)

```kotlin
class MediaCacheManager(
    private val context: Context,
    private val apiClient: ApiClient,
    private val maxCacheSize: Long = 500 * 1024 * 1024  // 500MB default
) {
    private val cacheDir = File(context.filesDir, "music_cache")

    init {
        cacheDir.mkdirs()
    }

    // Download and cache a song file
    suspend fun cacheSong(song: Song) {
        if (isCached(song.id)) return

        // Check if we need to evict old files
        enforceMaxCacheSize(song.fileSize)

        val file = File(cacheDir, "${song.id}.media")
        apiClient.downloadFile(song.fileUrl, file)

        // Record in Room DB
        songCacheDao.insert(CachedSong(
            songId = song.id,
            filePath = file.absolutePath,
            fileSize = song.fileSize,
            title = song.title,
            artistName = song.artistName,
            cachedAt = System.currentTimeMillis()
        ))
    }

    fun getCachedUri(songId: String): Uri? {
        val file = File(cacheDir, "${songId}.media")
        return if (file.exists()) Uri.fromFile(file) else null
    }

    fun isCached(songId: String): Boolean {
        return File(cacheDir, "${songId}.media").exists()
    }

    fun getCachedSongs(): List<CachedSong> {
        return songCacheDao.getAll()
    }

    // LRU eviction: remove oldest cached songs until under limit
    private suspend fun enforceMaxCacheSize(incomingSize: Int) {
        var currentSize = cacheDir.listFiles()?.sumOf { it.length() } ?: 0
        val target = maxCacheSize - incomingSize

        if (currentSize <= target) return

        val cached = songCacheDao.getAllOrderByOldest()
        for (song in cached) {
            if (currentSize <= target) break
            val file = File(song.filePath)
            if (file.exists()) {
                currentSize -= file.length()
                file.delete()
            }
            songCacheDao.delete(song.songId)
        }
    }

    // Pre-cache popular songs for offline playback
    suspend fun preCachePopularSongs(count: Int = 15) {
        val popular = apiClient.getPopularSongs(count)
        for (song in popular) {
            try {
                cacheSong(song)
            } catch (e: Exception) {
                // Log but don't fail — cache what we can
            }
        }
    }
}
```

### 4. Queue Manager (`QueueManager.kt`)

```kotlin
class QueueManager(
    private val queueRepository: QueueRepository
) {
    var currentItem: QueueItem? = null
        private set

    private val _queue = MutableStateFlow<List<QueueItem>>(emptyList())
    val queue: StateFlow<List<QueueItem>> = _queue

    // Called when WebSocket receives queue update
    fun updateQueue(items: List<QueueItem>) {
        _queue.value = items
        // Also persist to Room DB for offline recovery
        queueRepository.saveQueue(items)
    }

    fun getNextItem(): QueueItem? {
        val waiting = _queue.value.filter { it.status == "WAITING" }
            .sortedBy { it.position }
        currentItem = waiting.firstOrNull()
        return currentItem
    }

    fun advanceQueue() {
        currentItem?.let { current ->
            _queue.value = _queue.value.map {
                if (it.id == current.id) it.copy(status = "PLAYED") else it
            }
        }
    }

    // Load queue from Room DB (for recovery after reboot)
    suspend fun loadPersistedQueue(): List<QueueItem> {
        val persisted = queueRepository.getPersistedQueue()
        _queue.value = persisted
        return persisted
    }
}
```

### 5. Heartbeat Service (`HeartbeatService.kt`)

```kotlin
class HeartbeatService(
    private val socketManager: SocketManager,
    private val queueManager: QueueManager
) {
    private var heartbeatJob: Job? = null

    fun start(scope: CoroutineScope) {
        heartbeatJob = scope.launch {
            while (isActive) {
                socketManager.emitStatus(
                    currentSong = queueManager.currentItem?.song?.title,
                    queueLength = queueManager.queue.value.size
                )
                delay(30_000)  // Every 30 seconds
            }
        }
    }

    fun stop() {
        heartbeatJob?.cancel()
    }
}
```

### 6. Auto-Start on Boot (`BootReceiver.kt`)

```kotlin
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) {
            val launchIntent = Intent(context, MainActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(launchIntent)
        }
    }
}
```

AndroidManifest.xml:
```xml
<receiver android:name=".util.BootReceiver"
    android:enabled="true"
    android:exported="true">
    <intent-filter>
        <action android:name="android.intent.action.BOOT_COMPLETED" />
    </intent-filter>
</receiver>

<!-- Keep screen on, full screen, auto-start -->
<activity
    android:name=".ui.MainActivity"
    android:keepScreenOn="true"
    android:screenOrientation="landscape"
    android:theme="@style/Theme.Jukebox.Fullscreen"
    android:launchMode="singleTask">
    <intent-filter>
        <action android:name="android.intent.action.MAIN" />
        <category android:name="android.intent.category.LEANBACK_LAUNCHER" />
    </intent-filter>
</activity>
```

## TV Display UI

### Main Screen Layout
```
┌─────────────────────────────────────────────────────────────────┐
│                                                                 │
│                                                     ┌─────────┐│
│                                                     │  QR     ││
│           🎵 VIDEO / COVER ART                      │  Code   ││
│              (Full screen)                           │         ││
│                                                     │ Scan to ││
│                                                     │ Select  ││
│                                                     │ Songs   ││
│                                                     └─────────┘│
│                                                                 │
├──────────────────────────────────────────────────┬──────────────┤
│  ▶ Now Playing: "Evidências" - Chitãozinho       │  Bar do Zé   │
│  ████████████░░░░░░ 2:45 / 4:30                  │  🎵 Jukebox  │
├──────────────────────────────────────────────────┴──────────────┤
│  Next: 1. "Leão" - Marília  │  2. "Shallow" - Gaga  │  3 more  │
└─────────────────────────────────────────────────────────────────┘
```

**Elements:**
- **Video/Cover area**: If song has a video URL → play video full screen. If not → show album cover with animated background.
- **QR Code**: Always visible in corner. Contains URL to PWA for this machine.
- **Now Playing bar**: Song title, artist, progress bar, duration.
- **Queue preview**: Next 2-3 songs in queue.
- **Venue branding**: Bar name in corner (configurable by bar owner).
- **When queue is empty**: Play random cached songs with random entertainment videos.

### Setup Screen (First Run)
```
┌─────────────────────────────────────────┐
│                                         │
│        🎵 Jukebox Setup                 │
│                                         │
│   Server URL: [https://api.jukebox.app] │
│   Machine Key: [__________________]     │
│                                         │
│          [Connect & Start]              │
│                                         │
│   Status: Connecting...                 │
│                                         │
└─────────────────────────────────────────┘
```

- First-time setup: enter server URL and machine API key
- Machine key generated when admin registers machine in backend
- Settings saved to SharedPreferences
- After setup, app goes directly to player mode on future boots

## Offline Behavior

### When Network Goes Down:
1. WebSocket disconnects → Socket.IO auto-reconnects in background
2. Currently playing song continues (already buffered/cached)
3. Queue items already received continue to play in order
4. When queue is exhausted, play from offline cache (random cached songs)
5. Show small "Offline" indicator on screen
6. Heartbeat service continues attempting, backend marks as OFFLINE after 2 min

### When Network Returns:
1. Socket.IO reconnects automatically
2. App emits `player:request-queue` to get latest queue
3. If new songs were added while offline, they appear in queue
4. "Offline" indicator disappears
5. Heartbeat resumes → backend marks as ONLINE

### After Power Loss:
1. Android TV reboots → `BootReceiver` fires → `MainActivity` starts
2. App loads persisted queue from Room DB
3. Connects to WebSocket → requests fresh queue
4. Resumes playback from where it left off (or next song if current was lost)
5. Pre-caches popular songs in background

## Room Database

```kotlin
@Database(entities = [CachedSong::class, PersistedQueueItem::class, AppConfig::class], version = 1)
abstract class AppDatabase : RoomDatabase() {
    abstract fun cachedSongDao(): CachedSongDao
    abstract fun queueDao(): QueueDao
    abstract fun configDao(): ConfigDao
}

@Entity(tableName = "cached_songs")
data class CachedSong(
    @PrimaryKey val songId: String,
    val filePath: String,
    val fileSize: Int,
    val title: String,
    val artistName: String,
    val cachedAt: Long
)

@Entity(tableName = "persisted_queue")
data class PersistedQueueItem(
    @PrimaryKey val id: String,
    val songId: String,
    val position: Int,
    val status: String,
    val songTitle: String,
    val songArtist: String,
    val songFileUrl: String,
    val songVideoUrl: String?,
    val songCoverUrl: String?
)

@Entity(tableName = "app_config")
data class AppConfig(
    @PrimaryKey val key: String,
    val value: String
)
```

## Acceptance Criteria
- [ ] Android TV app starts and connects to backend via WebSocket
- [ ] App receives queue updates and plays songs in order
- [ ] ExoPlayer plays both audio and video files
- [ ] Song progress bar and metadata display correctly on screen
- [ ] QR code is always visible and scannable
- [ ] Queue preview shows next songs
- [ ] Offline cache stores 10-20 songs and plays them when queue is empty
- [ ] App continues playing when network drops (from cache/persisted queue)
- [ ] App auto-starts after power loss and resumes playback
- [ ] Heartbeat sends status every 30 seconds
- [ ] Player errors are reported to backend and song is skipped
- [ ] Setup screen allows initial configuration
- [ ] TV display is fullscreen, landscape, with keep-screen-on

## Do NOT
- Do not implement Chromecast casting FROM the TV app (the TV IS the player)
- Do not implement remote control via TV remote (all control is via PWA)
- Do not implement DRM or encrypted media extensions
- Do not implement video downloading for music videos (stream from URL, cache audio only)
- Do not implement multi-audio-output or Bluetooth speaker pairing (use TV's audio output)
