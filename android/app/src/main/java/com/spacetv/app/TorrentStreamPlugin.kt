package com.spacetv.app

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.os.IBinder
import android.util.Log
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.spacetv.app.stream.StreamProviderManager
import com.spacetv.app.stream.StreamSelector
import com.spacetv.app.stream.providers.VidApiProvider
import com.spacetv.app.stream.providers.CineSrcProvider
import com.spacetv.app.stream.providers.TorrentProvider
import kotlinx.coroutines.*
import kotlinx.coroutines.Dispatchers

@CapacitorPlugin(name = "TorrentStream")
class TorrentStreamPlugin : Plugin() {

    companion object {
        private const val TAG = "TorrentStreamPlugin"
    }

    private var streamService: SpaceTvStreamService? = null
    private var serviceBound = false
    private val pluginScope = CoroutineScope(Dispatchers.IO + SupervisorJob())

    private val providerManager = StreamProviderManager().apply {
        register(VidApiProvider())
        register(CineSrcProvider())
        register(TorrentProvider())
    }

    private val selector = StreamSelector()

    private val connection = object : ServiceConnection {
        override fun onServiceConnected(name: ComponentName?, service: IBinder?) {
            val binder = service as SpaceTvStreamService.LocalBinder
            streamService = binder.getService()
            serviceBound = true
            Log.i(TAG, "Service bound")
        }

        override fun onServiceDisconnected(name: ComponentName?) {
            streamService = null
            serviceBound = false
            Log.i(TAG, "Service unbound")
        }
    }

    @PluginMethod
    fun startStream(call: PluginCall) {
        val magnetUri = call.getString("magnetUri")
        if (magnetUri == null) {
            call.reject("Missing magnetUri parameter")
            return
        }

        val intent = Intent(context, SpaceTvStreamService::class.java).apply {
            putExtra("ACTION", "START")
            putExtra("MAGNET_URI", magnetUri)
        }
        context.startForegroundService(intent)

        val bindIntent = Intent(context, SpaceTvStreamService::class.java)
        context.bindService(bindIntent, connection, Context.BIND_AUTO_CREATE)

        val result = JSObject()
        result.put("status", "started")
        result.put("streamUrl", "http://127.0.0.1:${LocalStreamServer.DEFAULT_PORT}/stream")
        call.resolve(result)
    }

    @PluginMethod
    fun stopStream(call: PluginCall) {
        if (serviceBound) {
            val intent = Intent(context, SpaceTvStreamService::class.java).apply {
                putExtra("ACTION", "STOP")
            }
            context.startService(intent)
            context.unbindService(connection)
            serviceBound = false
            streamService = null
        }

        val result = JSObject()
        result.put("status", "stopped")
        call.resolve(result)
    }

    @PluginMethod
    fun getStatus(call: PluginCall) {
        val result = JSObject()
        result.put("isStreaming", streamService?.isDaemonReady ?: false)
        result.put("streamUrl", "http://127.0.0.1:${LocalStreamServer.DEFAULT_PORT}/stream")
        result.put("port", LocalStreamServer.DEFAULT_PORT)
        call.resolve(result)
    }

    @PluginMethod
    fun getProgress(call: PluginCall) {
        val result = JSObject()
        result.put("isStreaming", streamService?.isDaemonReady ?: false)
        call.resolve(result)
    }

    @PluginMethod
    fun searchTorrents(call: PluginCall) {
        val query = call.getString("query")
        if (query == null) {
            call.reject("Missing query parameter")
            return
        }

        val category = call.getInt("category") ?: UIndexSearcher.CATEGORY_ALL

        Thread {
            try {
                val searcher = UIndexSearcher()
                val results = searcher.search(query, category)
                val json = searcher.resultsToJson(results)

                val result = JSObject()
                result.put("results", json)
                result.put("count", results.size)
                call.resolve(result)
            } catch (e: Exception) {
                call.reject("Search failed: ${e.message}")
            }
        }.start()
    }

    @PluginMethod
    fun playWithNativePlayer(call: PluginCall) {
        val streamUrl = call.getString("streamUrl")
        val title = call.getString("title") ?: "Unknown"

        if (streamUrl == null) {
            call.reject("Missing streamUrl parameter")
            return
        }

        val intent = Intent(context, NativePlayerActivity::class.java).apply {
            putExtra(NativePlayerActivity.EXTRA_STREAM_URL, streamUrl)
            putExtra(NativePlayerActivity.EXTRA_TITLE, title)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)

        val result = JSObject()
        result.put("status", "playing")
        call.resolve(result)
    }

    @PluginMethod
    fun startStreamAndPlay(call: PluginCall) {
        val magnetUri = call.getString("magnetUri")
        val title = call.getString("title") ?: "Unknown"
        val contentId = call.getString("contentId") ?: title
        val season = call.getInt("season") ?: 0
        val episode = call.getInt("episode") ?: 0

        if (magnetUri == null) {
            call.reject("Missing magnetUri parameter")
            return
        }

        val intent = Intent(context, SpaceTvStreamService::class.java).apply {
            putExtra("ACTION", "START")
            putExtra("MAGNET_URI", magnetUri)
        }
        context.startForegroundService(intent)

        val streamUrl = "http://127.0.0.1:${LocalStreamServer.DEFAULT_PORT}/stream"
        val playerIntent = Intent(context, NativePlayerActivity::class.java).apply {
            putExtra(NativePlayerActivity.EXTRA_STREAM_URL, streamUrl)
            putExtra(NativePlayerActivity.EXTRA_TITLE, title)
            putExtra(NativePlayerActivity.EXTRA_CONTENT_ID, contentId)
            putExtra(NativePlayerActivity.EXTRA_MAGNET_URI, magnetUri)
            if (season > 0) putExtra(NativePlayerActivity.EXTRA_SEASON, season)
            if (episode > 0) putExtra(NativePlayerActivity.EXTRA_EPISODE, episode)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(playerIntent)

        val result = JSObject()
        result.put("status", "loading")
        result.put("streamUrl", streamUrl)
        result.put("title", title)
        result.put("contentId", contentId)
        result.put("magnetUri", magnetUri)
        if (season > 0) result.put("season", season)
        if (episode > 0) result.put("episode", episode)
        call.resolve(result)
    }

    @PluginMethod
    fun resolveStream(call: PluginCall) {
        val tmdbId = call.getInt("tmdbId")
        val mediaType = call.getString("mediaType") ?: "movie"
        val season = call.getInt("season") ?: 0
        val episode = call.getInt("episode") ?: 0

        if (tmdbId == null) {
            call.reject("Missing tmdbId parameter")
            return
        }

        pluginScope.launch {
            try {
                Log.i(TAG, "Resolving stream: TMDB:$tmdbId type=$mediaType")

                val streams = when (mediaType) {
                    "movie" -> providerManager.getMovieStreams(tmdbId)
                    "tv" -> providerManager.getEpisodeStreams(tmdbId, season, episode)
                    else -> providerManager.getMovieStreams(tmdbId)
                }

                val bestStream = selector.selectBest(streams)

                val result = JSObject()
                if (bestStream != null) {
                    result.put("status", "resolved")
                    result.put("provider", bestStream.provider)
                    result.put("url", bestStream.url)
                    result.put("format", bestStream.format.name)
                    result.put("quality", bestStream.quality ?: "Auto")
                    result.put("isDirect", bestStream.isDirect)

                    val headersObj = JSObject()
                    bestStream.headers.forEach { (k, v) -> headersObj.put(k, v) }
                    result.put("headers", headersObj)
                } else {
                    result.put("status", "no_streams")
                    result.put("message", "No streams available from any provider")
                }

                withContext(Dispatchers.Main) {
                    call.resolve(result)
                }
            } catch (e: Exception) {
                Log.e(TAG, "Stream resolution failed: ${e.message}")
                withContext(Dispatchers.Main) {
                    call.reject("Stream resolution failed: ${e.message}")
                }
            }
        }
    }

    @PluginMethod
    fun getProviderStatus(call: PluginCall) {
        pluginScope.launch {
            try {
                val health = providerManager.healthCheck()
                val result = JSObject()
                val providersObj = JSObject()
                health.forEach { (provider, healthy) ->
                    providersObj.put(provider.id, healthy)
                }
                result.put("providers", providersObj)
                result.put("count", health.size)

                withContext(Dispatchers.Main) {
                    call.resolve(result)
                }
            } catch (e: Exception) {
                withContext(Dispatchers.Main) {
                    call.reject("Health check failed: ${e.message}")
                }
            }
        }
    }
}
