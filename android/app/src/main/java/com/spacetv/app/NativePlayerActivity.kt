package com.spacetv.app

import android.annotation.SuppressLint
import android.content.SharedPreferences
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.WindowManager
import android.widget.ImageButton
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.SeekBar
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.common.TrackSelectionOverride
import androidx.media3.common.Tracks
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.DefaultLoadControl
import androidx.media3.exoplayer.trackselection.DefaultTrackSelector
import androidx.media3.ui.PlayerView
import java.net.HttpURLConnection
import java.net.URL

class NativePlayerActivity : AppCompatActivity() {

    companion object {
        const val EXTRA_STREAM_URL = "stream_url"
        const val EXTRA_TITLE = "title"
        const val EXTRA_CONTENT_ID = "content_id"
        const val EXTRA_SEASON = "season"
        const val EXTRA_EPISODE = "episode"
        const val EXTRA_MAGNET_URI = "magnet_uri"
        const val PREFS_NAME = "spacetv_playback_progress"
        const val RESUME_THRESHOLD_SECONDS = 10
        const val HEALTH_CHECK_INTERVAL_MS = 1500L
        const val MAX_WAIT_MS = 180000L
    }

    private var player: ExoPlayer? = null
    private var playerView: PlayerView? = null
    private var seekBar: SeekBar? = null
    private var tvCurrentTime: TextView? = null
    private var tvDuration: TextView? = null
    private var tvTitle: TextView? = null
    private var tvQuality: TextView? = null
    private var btnPlayPause: ImageButton? = null
    private var btnBack: ImageButton? = null
    private var btnRewind: ImageButton? = null
    private var btnForward: ImageButton? = null
    private var btnVolume: ImageButton? = null
    private var btnFullscreen: ImageButton? = null
    private var loadingContainer: LinearLayout? = null
    private var resumeContainer: LinearLayout? = null
    private var tvResumePosition: TextView? = null
    private var btnResume: TextView? = null
    private var btnStartOver: TextView? = null
    private var bottomControls: LinearLayout? = null
    private var topBar: LinearLayout? = null

    private var torrentLoadingView: LinearLayout? = null
    private var tvLoadingStatus: TextView? = null
    private var tvLoadingDetail: TextView? = null
    private var tvLoadingSpeed: TextView? = null
    private var tvLoadingSeeds: TextView? = null
    private var loadingProgressBar: ProgressBar? = null
    private var loadingSpinner: ProgressBar? = null

    private val handler = Handler(Looper.getMainLooper())
    private var isMuted = false
    private var savedPosition = 0L
    private var seekBarDragging = false
    private var controlsVisible = true
    private var isPlayerInitialized = false
    private var waitStartTime = 0L
    private var healthRunnable: Runnable? = null

    private val contentId: String by lazy {
        intent.getStringExtra(EXTRA_CONTENT_ID) ?: intent.getStringExtra(EXTRA_TITLE) ?: "unknown"
    }

    private val streamUrl: String by lazy {
        intent.getStringExtra(EXTRA_STREAM_URL) ?: "http://127.0.0.1:8090/stream"
    }

    private val title: String by lazy {
        intent.getStringExtra(EXTRA_TITLE) ?: "Unknown"
    }

    private val magnetUri: String? by lazy {
        intent.getStringExtra(EXTRA_MAGNET_URI)
    }

    private val prefs: SharedPreferences by lazy {
        getSharedPreferences(PREFS_NAME, MODE_PRIVATE)
    }

    @SuppressLint("UnsafeOptInUsageError")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_native_player)

        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        window.decorView.systemUiVisibility = (
            View.SYSTEM_UI_FLAG_FULLSCREEN or
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
        )

        bindViews()
        tvTitle?.text = title

        val directUrl = intent.getStringExtra(EXTRA_STREAM_URL)
        if (directUrl != null && !directUrl.contains("127.0.0.1")) {
            showResumeOrPlay(directUrl)
        } else {
            showTorrentLoading()
            startHealthPolling()
        }

        setupControls()
        startControlsAutoHide()
    }

    private fun bindViews() {
        playerView = findViewById(R.id.player_view)
        seekBar = findViewById(R.id.seek_bar)
        tvCurrentTime = findViewById(R.id.tv_current_time)
        tvDuration = findViewById(R.id.tv_duration)
        tvTitle = findViewById(R.id.tv_title)
        tvQuality = findViewById(R.id.tv_quality)
        btnPlayPause = findViewById(R.id.btn_play_pause)
        btnBack = findViewById(R.id.btn_back)
        btnRewind = findViewById(R.id.btn_rewind)
        btnForward = findViewById(R.id.btn_forward)
        btnVolume = findViewById(R.id.btn_volume)
        btnFullscreen = findViewById(R.id.btn_fullscreen)
        loadingContainer = findViewById(R.id.loading_container)
        resumeContainer = findViewById(R.id.resume_container)
        tvResumePosition = findViewById(R.id.tv_resume_position)
        btnResume = findViewById(R.id.btn_resume)
        btnStartOver = findViewById(R.id.btn_start_over)
        bottomControls = findViewById(R.id.bottom_controls)
        topBar = findViewById(R.id.top_bar)

        torrentLoadingView = findViewById(R.id.torrent_loading_container)
        tvLoadingStatus = findViewById(R.id.tv_loading_status)
        tvLoadingDetail = findViewById(R.id.tv_loading_detail)
        tvLoadingSpeed = findViewById(R.id.tv_loading_speed)
        tvLoadingSeeds = findViewById(R.id.tv_loading_seeds)
        loadingProgressBar = findViewById(R.id.loading_progress_bar)
        loadingSpinner = findViewById(R.id.loading_spinner)
    }

    private fun showTorrentLoading() {
        loadingContainer?.visibility = View.GONE
        resumeContainer?.visibility = View.GONE
        bottomControls?.visibility = View.GONE
        topBar?.visibility = View.GONE
        torrentLoadingView?.visibility = View.VISIBLE
        playerView?.visibility = View.GONE

        tvLoadingStatus?.text = "Searching torrents..."
        tvLoadingDetail?.text = title
        tvLoadingSpeed?.text = "--"
        tvLoadingSeeds?.text = ""
        loadingProgressBar?.isIndeterminate = true
        loadingSpinner?.visibility = View.VISIBLE
        waitStartTime = System.currentTimeMillis()
    }

    private fun startHealthPolling() {
        healthRunnable = object : Runnable {
            override fun run() {
                if (isPlayerInitialized || isFinishing) return

                val elapsed = System.currentTimeMillis() - waitStartTime
                if (elapsed > MAX_WAIT_MS) {
                    runOnUiThread {
                        tvLoadingStatus?.text = "Stream unavailable"
                        tvLoadingDetail?.text = "No torrents found or download too slow"
                        loadingSpinner?.visibility = View.GONE
                        loadingProgressBar?.visibility = View.GONE
                    }
                    return
                }

                updateLoadingStatus(elapsed)

                Thread {
                    try {
                        val url = URL("http://127.0.0.1:${LocalStreamServer.DEFAULT_PORT}/health")
                        val connection = url.openConnection() as HttpURLConnection
                        connection.connectTimeout = 1000
                        connection.readTimeout = 1000
                        val code = connection.responseCode
                        connection.disconnect()

                        if (code == 200) {
                            runOnUiThread {
                                tvLoadingStatus?.text = "Stream ready!"
                                tvLoadingDetail?.text = "Starting player..."
                                loadingProgressBar?.isIndeterminate = true
                                handler.postDelayed({
                                    if (!isPlayerInitialized && !isFinishing) {
                                        showResumeOrPlay(streamUrl)
                                    }
                                }, 500)
                            }
                            return@Thread
                        }
                    } catch (_: Exception) {
                    }

                    handler.postDelayed(this, HEALTH_CHECK_INTERVAL_MS)
                }.start()
            }
        }

        handler.postDelayed(healthRunnable!!, HEALTH_CHECK_INTERVAL_MS)
    }

    private fun updateLoadingStatus(elapsedMs: Long) {
        val seconds = (elapsedMs / 1000).toInt()
        runOnUiThread {
            when {
                seconds < 5 -> {
                    tvLoadingStatus?.text = "Searching torrents..."
                    tvLoadingDetail?.text = "Finding the best source for: $title"
                    loadingProgressBar?.isIndeterminate = true
                }
                seconds < 15 -> {
                    tvLoadingStatus?.text = "Connecting to peers..."
                    tvLoadingDetail?.text = "Establishing DHT connections"
                    tvLoadingSpeed?.text = "Connecting..."
                }
                seconds < 30 -> {
                    tvLoadingStatus?.text = "Downloading metadata..."
                    tvLoadingDetail?.text = "Fetching torrent information"
                    loadingProgressBar?.isIndeterminate = true
                }
                else -> {
                    tvLoadingStatus?.text = "Buffering stream..."
                    val downloaded = (seconds - 20) * 50
                    tvLoadingDetail?.text = "Downloading: ~${downloaded}MB buffered"
                    tvLoadingSpeed?.text = "Downloading..."
                    loadingProgressBar?.isIndeterminate = false
                    loadingProgressBar?.progress = minOf((seconds * 2), 90)
                }
            }
        }
    }

    private fun showResumeOrPlay(url: String) {
        torrentLoadingView?.visibility = View.GONE
        playerView?.visibility = View.VISIBLE
        topBar?.visibility = View.VISIBLE

        val savedPos = prefs.getLong("${contentId}_position", 0L)
        val savedDuration = prefs.getLong("${contentId}_duration", 0L)

        if (savedPos > RESUME_THRESHOLD_SECONDS && savedDuration > 0 && savedPos / savedDuration < 0.95) {
            savedPosition = savedPos
            showResumePrompt(savedPos)
        } else {
            initializePlayer(url, 0L)
        }
    }

    private fun showResumePrompt(position: Long) {
        loadingContainer?.visibility = View.GONE
        resumeContainer?.visibility = View.VISIBLE
        tvResumePosition?.text = "at ${formatTime(position)}"

        btnResume?.setOnClickListener {
            resumeContainer?.visibility = View.GONE
            initializePlayer(streamUrl, savedPosition)
        }

        btnStartOver?.setOnClickListener {
            resumeContainer?.visibility = View.GONE
            prefs.edit().remove("${contentId}_position").remove("${contentId}_duration").apply()
            initializePlayer(streamUrl, 0L)
        }
    }

    @SuppressLint("UnsafeOptInUsageError")
    private fun initializePlayer(url: String, seekToMs: Long) {
        if (isPlayerInitialized) return
        isPlayerInitialized = true

        loadingContainer?.visibility = View.VISIBLE
        bottomControls?.visibility = View.GONE

        val loadControl = DefaultLoadControl.Builder()
            .setBufferDurationsMs(15000, 60000, 1000, 2000)
            .setTargetBufferBytes(C.LENGTH_UNSET)
            .setPrioritizeTimeOverSizeThresholds(true)
            .build()

        val trackSelector = DefaultTrackSelector(this)

        player = ExoPlayer.Builder(this)
            .setLoadControl(loadControl)
            .setTrackSelector(trackSelector)
            .setHandleAudioBecomingNoisy(true)
            .build()
            .apply {
                playerView?.player = this

                setMediaItem(MediaItem.fromUri(url))

                addListener(object : Player.Listener {
                    override fun onPlaybackStateChanged(playbackState: Int) {
                        when (playbackState) {
                            Player.STATE_BUFFERING -> {
                                loadingContainer?.visibility = View.VISIBLE
                            }
                            Player.STATE_READY -> {
                                loadingContainer?.visibility = View.GONE
                                bottomControls?.visibility = View.VISIBLE
                                tvDuration?.text = formatTime(duration)
                                tvQuality?.text = "P2P"

                                if (seekToMs > 0 && currentPosition < seekToMs) {
                                    seekTo(seekToMs)
                                }
                            }
                            Player.STATE_ENDED -> {
                                prefs.edit()
                                    .remove("${contentId}_position")
                                    .remove("${contentId}_duration")
                                    .apply()
                                finish()
                            }
                            Player.STATE_IDLE -> {}
                        }
                    }

                    override fun onPlayerError(error: PlaybackException) {
                        loadingContainer?.visibility = View.GONE
                        tvTitle?.text = "Error: ${error.message}"
                    }

                    override fun onTracksChanged(tracks: Tracks) {
                        for (group in tracks.groups) {
                            if (group.type == C.TRACK_TYPE_VIDEO && group.length > 1) {
                                val highestIndex = group.length - 1
                                val override = TrackSelectionOverride(group.mediaTrackGroup, listOf(highestIndex))
                                trackSelector.setParameters(
                                    trackSelector.buildUponParameters().setOverrideForType(override)
                                )
                            }
                        }
                    }
                })

                prepare()
                playWhenReady = true
            }

        startProgressUpdate()
    }

    private fun setupControls() {
        btnBack?.setOnClickListener { finish() }

        btnPlayPause?.setOnClickListener {
            player?.let { p ->
                if (p.isPlaying) {
                    p.pause()
                    btnPlayPause?.setImageResource(android.R.drawable.ic_media_play)
                } else {
                    p.play()
                    btnPlayPause?.setImageResource(android.R.drawable.ic_media_pause)
                }
            }
        }

        btnRewind?.setOnClickListener { player?.let { p -> p.seekTo((p.currentPosition - 10000).coerceAtLeast(0)) } }
        btnForward?.setOnClickListener { player?.let { p -> p.seekTo((p.currentPosition + 10000).coerceAtMost(p.duration)) } }

        btnVolume?.setOnClickListener {
            player?.let { p ->
                isMuted = !isMuted
                p.volume = if (isMuted) 0f else 1f
                btnVolume?.setImageResource(
                    if (isMuted) android.R.drawable.ic_lock_silent_mode
                    else android.R.drawable.ic_lock_silent_mode_off
                )
            }
        }

        btnFullscreen?.setOnClickListener {
            window.decorView.systemUiVisibility = (
                View.SYSTEM_UI_FLAG_FULLSCREEN or
                View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            )
        }

        seekBar?.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(seekBar: SeekBar?, progress: Int, fromUser: Boolean) {
                if (fromUser) {
                    val duration = player?.duration ?: 0L
                    val position = (progress.toLong() * duration / 1000)
                    tvCurrentTime?.text = formatTime(position)
                }
            }

            override fun onStartTrackingTouch(seekBar: SeekBar?) {
                seekBarDragging = true
            }

            override fun onStopTrackingTouch(seekBar: SeekBar?) {
                seekBar?.let { sb ->
                    val duration = player?.duration ?: 0L
                    val position = (sb.progress.toLong() * duration / 1000)
                    player?.seekTo(position)
                }
                seekBarDragging = false
            }
        })

        playerView?.setOnClickListener { toggleControlsVisibility() }
    }

    private fun toggleControlsVisibility() {
        controlsVisible = !controlsVisible
        val visibility = if (controlsVisible) View.VISIBLE else View.GONE
        topBar?.visibility = visibility
        bottomControls?.visibility = visibility

        if (controlsVisible) {
            startControlsAutoHide()
        }
    }

    private fun startControlsAutoHide() {
        handler.removeCallbacksAndMessages(null)
        handler.postDelayed({
            if (player?.isPlaying == true && !isFinishing) {
                controlsVisible = false
                topBar?.visibility = View.GONE
                bottomControls?.visibility = View.GONE
            }
        }, 4000)
    }

    private fun startProgressUpdate() {
        val runnable = object : Runnable {
            override fun run() {
                player?.let { p ->
                    if (!seekBarDragging && p.isPlaying) {
                        val position = p.currentPosition
                        val duration = p.duration
                        if (duration > 0) {
                            val progress = (position * 1000 / duration).toInt()
                            seekBar?.progress = progress
                            tvCurrentTime?.text = formatTime(position)
                            tvDuration?.text = formatTime(duration)
                        }
                    }
                }
                handler.postDelayed(this, 500)
            }
        }
        handler.post(runnable)
    }

    private fun saveProgress() {
        player?.let { p ->
            val position = p.currentPosition
            val duration = p.duration
            if (duration > 0 && position / duration < 0.95) {
                prefs.edit()
                    .putLong("${contentId}_position", position)
                    .putLong("${contentId}_duration", duration)
                    .apply()
            } else {
                prefs.edit()
                    .remove("${contentId}_position")
                    .remove("${contentId}_duration")
                    .apply()
            }
        }
    }

    private fun formatTime(ms: Long): String {
        val totalSeconds = ms / 1000
        val hours = totalSeconds / 3600
        val minutes = (totalSeconds % 3600) / 60
        val seconds = totalSeconds % 60
        return if (hours > 0) {
            String.format("%d:%02d:%02d", hours, minutes, seconds)
        } else {
            String.format("%d:%02d", minutes, seconds)
        }
    }

    override fun onPause() {
        super.onPause()
        saveProgress()
        player?.pause()
    }

    override fun onStop() {
        super.onStop()
        saveProgress()
        player?.release()
        player = null
        healthRunnable?.let { handler.removeCallbacks(it) }
        handler.removeCallbacksAndMessages(null)
    }

    override fun onDestroy() {
        super.onDestroy()
        saveProgress()
        healthRunnable?.let { handler.removeCallbacks(it) }
        handler.removeCallbacksAndMessages(null)
    }
}
