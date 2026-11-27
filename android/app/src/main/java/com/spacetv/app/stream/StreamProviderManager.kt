package com.spacetv.app.stream

import android.util.Log
import com.spacetv.app.stream.model.*
import kotlinx.coroutines.*

class StreamProviderManager(
    private val providers: MutableList<StreamProvider> = mutableListOf()
) {
    companion object {
        private const val TAG = "StreamProviderManager"
        private const val PROVIDER_TIMEOUT_MS = 15_000L
    }

    fun register(provider: StreamProvider) {
        providers.add(provider)
        Log.i(TAG, "Registered provider: ${provider.id} (${provider.name})")
    }

    fun unregister(providerId: String) {
        providers.removeAll { it.id == providerId }
    }

    fun getProvider(id: String): StreamProvider? = providers.find { it.id == id }
    fun getProviders(): List<StreamProvider> = providers.toList()

    suspend fun healthCheck(): Map<StreamProvider, Boolean> {
        val result = mutableMapOf<StreamProvider, Boolean>()
        for (provider in providers) {
            result[provider] = try {
                withTimeout(PROVIDER_TIMEOUT_MS) { provider.healthCheck() }
            } catch (e: Exception) {
                false
            }
        }
        return result
    }

    suspend fun getMovieStreams(tmdbId: Int): List<StreamSource> {
        val allStreams = mutableListOf<StreamSource>()

        for (provider in providers) {
            try {
                Log.i(TAG, "Trying provider: ${provider.id} for movie TMDB:$tmdbId")
                val result = withTimeout(PROVIDER_TIMEOUT_MS) {
                    provider.getMovieStreams(tmdbId)
                }
                when (result) {
                    is ProviderResult.Success -> {
                        val valid = result.streams.filter { it.isValid() }
                        if (valid.isNotEmpty()) {
                            allStreams.addAll(valid)
                            Log.i(TAG, "Provider ${provider.id} returned ${valid.size} streams")
                            break
                        }
                    }
                    is ProviderResult.Failure -> {
                        Log.w(TAG, "Provider ${provider.id} failed: ${result.error.code}")
                    }
                }
            } catch (e: TimeoutCancellationException) {
                Log.w(TAG, "Provider ${provider.id} timed out")
            } catch (e: Exception) {
                Log.e(TAG, "Provider ${provider.id} exception: ${e.message}")
            }
        }
        return allStreams
    }

    suspend fun getEpisodeStreams(tmdbId: Int, season: Int, episode: Int): List<StreamSource> {
        val allStreams = mutableListOf<StreamSource>()

        for (provider in providers) {
            try {
                Log.i(TAG, "Trying provider: ${provider.id} for TV TMDB:$tmdbId S${season}E$episode")
                val result = withTimeout(PROVIDER_TIMEOUT_MS) {
                    provider.getEpisodeStreams(tmdbId, season, episode)
                }
                when (result) {
                    is ProviderResult.Success -> {
                        val valid = result.streams.filter { it.isValid() }
                        if (valid.isNotEmpty()) {
                            allStreams.addAll(valid)
                            break
                        }
                    }
                    is ProviderResult.Failure -> {
                        Log.w(TAG, "Provider ${provider.id} failed: ${result.error.code}")
                    }
                }
            } catch (e: TimeoutCancellationException) {
                Log.w(TAG, "Provider ${provider.id} timed out")
            } catch (e: Exception) {
                Log.e(TAG, "Provider ${provider.id} exception: ${e.message}")
            }
        }
        return allStreams
    }
}
