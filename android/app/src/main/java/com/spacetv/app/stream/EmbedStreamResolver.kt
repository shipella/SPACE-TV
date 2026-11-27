package com.spacetv.app.stream

import android.util.Log
import com.spacetv.app.stream.model.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.net.HttpURLConnection
import java.net.URL

class EmbedStreamResolver : StreamResolver {
    companion object {
        private const val TAG = "EmbedStreamResolver"
    }

    override suspend fun resolve(candidate: StreamCandidate): List<StreamSource> {
        return withContext(Dispatchers.IO) {
            listOf(
                StreamSource(
                    provider = candidate.provider,
                    url = candidate.url,
                    format = candidate.format,
                    headers = candidate.headers,
                    isDirect = !candidate.requiresResolver
                )
            )
        }
    }

    override suspend fun validate(url: String): Boolean {
        return withContext(Dispatchers.IO) {
            try {
                val conn = URL(url).openConnection() as HttpURLConnection
                conn.connectTimeout = 10_000
                conn.readTimeout = 10_000
                conn.requestMethod = "HEAD"
                conn.instanceFollowRedirects = true
                val code = conn.responseCode
                conn.disconnect()
                code in 200..399
            } catch (e: Exception) {
                Log.w(TAG, "Validation failed: ${e.message}")
                false
            }
        }
    }
}
