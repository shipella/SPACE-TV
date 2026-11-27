package com.spacetv.app

import android.content.Context
import android.util.Log
import com.frostwire.jlibtorrent.*
import com.frostwire.jlibtorrent.alerts.*
import java.io.File
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

class TorrentDaemonManager(private val context: Context) {

    companion object {
        private const val TAG = "TorrentDaemon"
        private const val SESSION_PORT = 6881
    }

    private var sessionManager: SessionManager? = null
    private var currentHandle: TorrentHandle? = null
    private var downloadDir: File? = null
    private var listener: TorrentListener? = null

    @Volatile
    var isStreaming = false
        private set

    @Volatile
    var currentStreamUrl: String? = null
        private set

    @Volatile
    var downloadProgress: Float = 0f
        private set

    @Volatile
    var totalDownloaded: Long = 0L
        private set

    @Volatile
    var totalSize: Long = 0L
        private set

    @Volatile
    var downloadSpeed: Long = 0L
        private set

    @Volatile
    var uploadSpeed: Long = 0L
        private set

    @Volatile
    var seeders: Int = 0
        private set

    @Volatile
    var peers: Int = 0
        private set

    interface TorrentListener {
        fun onMetadataReceived(info: TorrentInfo)
        fun onProgress(progress: Float, downloaded: Long, total: Long)
        fun onStreamingReady(streamUrl: String)
        fun onError(error: String)
        fun onStateChanged(state: String)
    }

    fun initialize(listener: TorrentListener) {
        this.listener = listener
        this.downloadDir = File(context.filesDir, "torrents")
        downloadDir?.mkdirs()

        try {
            val sm = SessionManager()
            sm.start()
            sessionManager = sm
            Log.i(TAG, "SessionManager initialized and started successfully")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to initialize SessionManager", e)
            listener.onError("Failed to initialize torrent session: ${e.message}")
        }
    }

    fun addTorrent(magnetUri: String) {
        val sm = sessionManager ?: run {
            listener?.onError("Session not initialized")
            return
        }

        try {
            sm.download(magnetUri, downloadDir, com.frostwire.jlibtorrent.swig.torrent_flags_t())

            val latch = CountDownLatch(1)
            var addedHandle: TorrentHandle? = null

            val alertListener = object : AlertListener {
                override fun types(): IntArray = intArrayOf(AlertType.ADD_TORRENT.swig())

                override fun alert(alert: Alert<*>) {
                    when (alert) {
                        is AddTorrentAlert -> {
                            addedHandle = alert.handle()
                            latch.countDown()
                        }
                        else -> {}
                    }
                }
            }

            sm.addListener(alertListener)

            if (!latch.await(15, TimeUnit.SECONDS)) {
                sm.removeListener(alertListener)
                listener?.onError("Timeout adding torrent")
                return
            }

            sm.removeListener(alertListener)

            currentHandle = addedHandle
            setupTorrentCallbacks(addedHandle)

            addedHandle?.resume()
            isStreaming = true

            Log.i(TAG, "Torrent added successfully")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to add torrent", e)
            listener?.onError("Failed to add torrent: ${e.message}")
        }
    }

    private fun setupTorrentCallbacks(handle: TorrentHandle?) {
        handle?.let { h ->
            Thread {
                while (isStreaming) {
                    try {
                        val status = h.status()
                        totalSize = status.total()
                        totalDownloaded = status.totalDone()
                        downloadSpeed = status.downloadRate().toLong()
                        uploadSpeed = status.uploadRate().toLong()
                        seeders = status.numSeeds()
                        peers = status.numPeers()

                        if (totalSize > 0) {
                            downloadProgress = totalDownloaded.toFloat() / totalSize.toFloat()
                        }

                        listener?.onProgress(downloadProgress, totalDownloaded, totalSize)

                        val state = status.state()
                        when {
                            state == TorrentStatus.State.DOWNLOADING_METADATA -> {
                                listener?.onStateChanged("Downloading metadata...")
                            }
                            state == TorrentStatus.State.DOWNLOADING -> {
                                listener?.onStateChanged("Downloading...")
                                checkStreamability(h)
                            }
                            state == TorrentStatus.State.FINISHED -> {
                                listener?.onStateChanged("Complete")
                                val url = getStreamUrl(h)
                                if (url != null) {
                                    currentStreamUrl = url
                                    listener?.onStreamingReady(url)
                                }
                            }
                        }

                        Thread.sleep(500)
                    } catch (e: Exception) {
                        Log.e(TAG, "Error in status loop", e)
                        break
                    }
                }
            }.start()
        }
    }

    private fun checkStreamability(handle: TorrentHandle) {
        if (currentStreamUrl != null) return

        try {
            val info = handle.torrentFile() ?: return
            val videoFileIndex = findVideoFileIndex(info) ?: return

            val status = handle.status()
            val pieces = status.pieces()
            val pieceLength = info.pieceLength().toLong()

            val files = info.files()
            val fileOffset = files.fileOffset(videoFileIndex.toInt())
            val fileLength = files.fileSize(videoFileIndex.toInt())

            val startPiece = (fileOffset / pieceLength).toInt()
            val endPiece = ((fileOffset + fileLength - 1) / pieceLength).toInt()

            var downloadedPieces = 0
            for (i in startPiece..endPiece) {
                if (i < pieces.size() && pieces.getBit(i)) {
                    downloadedPieces++
                }
            }

            if (downloadedPieces >= 4) {
                val url = getStreamUrl(handle)
                if (url != null) {
                    currentStreamUrl = url
                    listener?.onStreamingReady(url)
                    Log.i(TAG, "Stream ready at $url")
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error checking streamability", e)
        }
    }

    private fun findVideoFileIndex(info: TorrentInfo): Long? {
        val files = info.files()
        val videoExtensions = listOf(".mkv", ".mp4", ".avi", ".mov", ".wmv", ".flv", ".webm", ".m4v")

        for (i in 0 until files.numFiles()) {
            val path = files.filePath(i)
            if (videoExtensions.any { path.lowercase().endsWith(it) }) {
                return i.toLong()
            }
        }
        return null
    }

    fun getStreamUrl(handle: TorrentHandle? = currentHandle): String? {
        val h = handle ?: return null
        val info = h.torrentFile() ?: return null
        val files = info.files()
        val videoExtensions = listOf(".mkv", ".mp4", ".avi", ".mov", ".wmv", ".flv", ".webm", ".m4v")

        for (i in 0 until files.numFiles()) {
            val path = files.filePath(i)
            if (videoExtensions.any { path.lowercase().endsWith(it) }) {
                val fullPath = File(downloadDir, path)
                if (fullPath.exists()) {
                    return "http://127.0.0.1:${LocalStreamServer.DEFAULT_PORT}/stream?file=${java.net.URLEncoder.encode(fullPath.absolutePath, "UTF-8")}"
                }
            }
        }
        return null
    }

    fun pause() {
        currentHandle?.pause()
    }

    fun resume() {
        currentHandle?.resume()
    }

    fun stop() {
        isStreaming = false
        currentStreamUrl = null
        currentHandle?.pause()
        currentHandle = null
        sessionManager?.pause()
        Log.i(TAG, "Torrent daemon stopped")
    }

    fun destroy() {
        stop()
        sessionManager?.stop()
        sessionManager = null
        Log.i(TAG, "Torrent daemon destroyed")
    }

    fun getSessionPort(): Int = SESSION_PORT
}
