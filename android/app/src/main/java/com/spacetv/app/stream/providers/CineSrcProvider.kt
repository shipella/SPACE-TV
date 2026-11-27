package com.spacetv.app.stream.providers

import android.util.Log
import com.spacetv.app.stream.StreamProvider
import com.spacetv.app.stream.model.*

class CineSrcProvider : StreamProvider {
    companion object {
        private const val TAG = "CineSrcProvider"
        private const val BASE_URL = "https://cinesrc.st"
    }

    override val id: String = "cinesrc"
    override val name: String = "CineSrc"
    override val capabilities: ProviderCapabilities = ProviderCapabilities(
        movies = true,
        tvShows = true,
        episodes = true,
        subtitles = true,
        multipleQualities = true,
        hls = true,
        mp4 = true
    )

    override suspend fun getMovieStreams(tmdbId: Int): ProviderResult {
        return try {
            val url = "$BASE_URL/embed/movie/$tmdbId"
            Log.i(TAG, "Fetching movie streams for TMDB:$tmdbId")

            val stream = StreamSource(
                provider = id,
                url = url,
                format = StreamFormat.HLS,
                quality = "Auto",
                label = "CineSrc",
                headers = mapOf("Referer" to "$BASE_URL/"),
                tmdbId = tmdbId,
                mediaType = StreamSource.MediaType.MOVIE,
                isDirect = false
            )

            ProviderResult.Success(
                provider = id,
                streams = listOf(stream)
            )
        } catch (e: Exception) {
            Log.e(TAG, "Error fetching movie streams: ${e.message}")
            ProviderResult.Failure(
                provider = id,
                error = ProviderError(id, ProviderErrorCode.UNKNOWN, e.message ?: "Unknown error", e)
            )
        }
    }

    override suspend fun getEpisodeStreams(tmdbId: Int, season: Int, episode: Int): ProviderResult {
        return try {
            val url = "$BASE_URL/embed/tv/$tmdbId?s=$season&e=$episode"
            Log.i(TAG, "Fetching episode streams for TMDB:$tmdbId S${season}E$episode")

            val stream = StreamSource(
                provider = id,
                url = url,
                format = StreamFormat.HLS,
                quality = "Auto",
                label = "CineSrc",
                headers = mapOf("Referer" to "$BASE_URL/"),
                tmdbId = tmdbId,
                mediaType = StreamSource.MediaType.TV,
                season = season,
                episode = episode,
                isDirect = false
            )

            ProviderResult.Success(
                provider = id,
                streams = listOf(stream)
            )
        } catch (e: Exception) {
            Log.e(TAG, "Error fetching episode streams: ${e.message}")
            ProviderResult.Failure(
                provider = id,
                error = ProviderError(id, ProviderErrorCode.UNKNOWN, e.message ?: "Unknown error", e)
            )
        }
    }

    override suspend fun healthCheck(): Boolean {
        return try {
            val url = java.net.URL("https://cinesrc.st")
            val conn = url.openConnection() as java.net.HttpURLConnection
            conn.connectTimeout = 5000
            conn.readTimeout = 5000
            conn.requestMethod = "HEAD"
            val code = conn.responseCode
            conn.disconnect()
            code in 200..399
        } catch (e: Exception) {
            Log.w(TAG, "Health check failed: ${e.message}")
            false
        }
    }
}
