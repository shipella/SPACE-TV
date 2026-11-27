package com.spacetv.app.stream.providers

import android.util.Log
import com.spacetv.app.stream.StreamProvider
import com.spacetv.app.stream.model.*
import com.spacetv.app.UIndexSearcher

class TorrentProvider : StreamProvider {
    companion object {
        private const val TAG = "TorrentProvider"
        private const val LOCAL_STREAM_URL = "http://127.0.0.1:8090/stream"
    }

    override val id: String = "torrent"
    override val name: String = "Torrent"
    override val capabilities: ProviderCapabilities = ProviderCapabilities(
        movies = true,
        tvShows = true,
        episodes = false,
        subtitles = false,
        multipleQualities = false,
        hls = false,
        mp4 = true
    )

    override suspend fun getMovieStreams(tmdbId: Int): ProviderResult {
        return try {
            Log.i(TAG, "Torrent provider does not directly resolve streams, returns local server URL")
            Log.i(TAG, "Movie TMDB:$tmdbId - use startStreamAndPlay via plugin to start torrent download")

            val stream = StreamSource(
                provider = id,
                url = LOCAL_STREAM_URL,
                format = StreamFormat.MP4,
                quality = "Auto",
                label = "Torrent (P2P)",
                tmdbId = tmdbId,
                mediaType = StreamSource.MediaType.MOVIE,
                isDirect = true
            )

            ProviderResult.Success(
                provider = id,
                streams = listOf(stream)
            )
        } catch (e: Exception) {
            Log.e(TAG, "Error: ${e.message}")
            ProviderResult.Failure(
                provider = id,
                error = ProviderError(id, ProviderErrorCode.UNKNOWN, e.message ?: "Unknown error", e)
            )
        }
    }

    override suspend fun getEpisodeStreams(tmdbId: Int, season: Int, episode: Int): ProviderResult {
        return try {
            Log.i(TAG, "Torrent provider: TV TMDB:$tmdbId S${season}E$episode - use startStreamAndPlay via plugin")

            val stream = StreamSource(
                provider = id,
                url = LOCAL_STREAM_URL,
                format = StreamFormat.MP4,
                quality = "Auto",
                label = "Torrent (P2P)",
                tmdbId = tmdbId,
                mediaType = StreamSource.MediaType.TV,
                season = season,
                episode = episode,
                isDirect = true
            )

            ProviderResult.Success(
                provider = id,
                streams = listOf(stream)
            )
        } catch (e: Exception) {
            Log.e(TAG, "Error: ${e.message}")
            ProviderResult.Failure(
                provider = id,
                error = ProviderError(id, ProviderErrorCode.UNKNOWN, e.message ?: "Unknown error", e)
            )
        }
    }

    override suspend fun healthCheck(): Boolean {
        return try {
            val url = java.net.URL("http://127.0.0.1:8090/health")
            val conn = url.openConnection() as java.net.HttpURLConnection
            conn.connectTimeout = 3000
            conn.readTimeout = 3000
            conn.requestMethod = "GET"
            val code = conn.responseCode
            conn.disconnect()
            code == 200
        } catch (_: Exception) {
            false
        }
    }
}
