package com.spacetv.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.os.Binder
import android.os.Build
import android.os.IBinder
import android.util.Log
import androidx.core.app.NotificationCompat

class SpaceTvStreamService : Service() {

    companion object {
        private const val TAG = "SpaceTvStreamService"
        private const val NOTIFICATION_ID = 1001
        private const val CHANNEL_ID = "spacetv_stream_channel"
        private const val CHANNEL_NAME = "SpaceTV Streaming"
    }

    private val binder = LocalBinder()
    private var daemonManager: TorrentDaemonManager? = null
    private var streamServer: LocalStreamServer? = null
    var isDaemonReady = false
        private set

    inner class LocalBinder : Binder() {
        fun getService(): SpaceTvStreamService = this@SpaceTvStreamService
    }

    override fun onBind(intent: Intent?): IBinder = binder

    override fun onCreate() {
        super.onCreate()
        Log.i(TAG, "Service created")
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val action = intent?.getStringExtra("ACTION")
        
        when (action) {
            "START" -> {
                val magnetUri = intent.getStringExtra("MAGNET_URI")
                if (magnetUri != null) {
                    startStreaming(magnetUri)
                } else {
                    Log.e(TAG, "No magnet URI provided")
                    stopSelf()
                }
            }
            "STOP" -> {
                stopStreaming()
                stopSelf()
            }
            else -> {
                Log.d(TAG, "Unknown action: $action")
            }
        }
        
        return START_NOT_STICKY
    }

    private fun startStreaming(magnetUri: String) {
        startForeground(NOTIFICATION_ID, buildNotification("Initializing stream engine..."))

        Thread {
            try {
                streamServer = LocalStreamServer()
                streamServer?.start()
                Log.i(TAG, "Local stream server started on port ${LocalStreamServer.DEFAULT_PORT}")

                daemonManager = TorrentDaemonManager(this)
                daemonManager?.initialize(object : TorrentDaemonManager.TorrentListener {
                    override fun onMetadataReceived(info: com.frostwire.jlibtorrent.TorrentInfo) {
                        updateNotification("Metadata received: ${info.name()}")
                    }

                    override fun onProgress(progress: Float, downloaded: Long, total: Long) {
                        val progressPercent = (progress * 100).toInt()
                        val downloadedMB = downloaded / (1024 * 1024)
                        val totalMB = total / (1024 * 1024)
                        updateNotification("Downloading: $progressPercent% ($downloadedMB MB / $totalMB MB)")
                    }

                    override fun onStreamingReady(streamUrl: String) {
                        isDaemonReady = true
                        updateNotification("Stream ready - Tap to play")
                        Log.i(TAG, "Streaming ready at: $streamUrl")
                    }

                    override fun onError(error: String) {
                        updateNotification("Error: $error")
                        Log.e(TAG, "Torrent error: $error")
                    }

                    override fun onStateChanged(state: String) {
                        updateNotification(state)
                    }
                })

                daemonManager?.addTorrent(magnetUri)
            } catch (e: Exception) {
                Log.e(TAG, "Failed to start streaming", e)
                updateNotification("Failed to start: ${e.message}")
            }
        }.start()
    }

    private fun stopStreaming() {
        daemonManager?.destroy()
        daemonManager = null
        
        streamServer?.stop()
        streamServer = null
        
        isDaemonReady = false
        Log.i(TAG, "Streaming stopped")
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                CHANNEL_NAME,
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "SpaceTV streaming notifications"
                setShowBadge(false)
            }
            val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            manager.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(text: String): Notification {
        val intent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        val pendingIntent = PendingIntent.getActivity(
            this, 0, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("SpaceTV")
            .setContentText(text)
            .setSmallIcon(android.R.drawable.ic_media_play)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .setSilent(true)
            .build()
    }

    private fun updateNotification(text: String) {
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.notify(NOTIFICATION_ID, buildNotification(text))
    }

    override fun onDestroy() {
        stopStreaming()
        super.onDestroy()
        Log.i(TAG, "Service destroyed")
    }
}
