package com.spacetv.app.stream

import com.spacetv.app.stream.model.ProviderCapabilities
import com.spacetv.app.stream.model.ProviderResult

interface StreamProvider {
    val id: String
    val name: String
    val capabilities: ProviderCapabilities

    suspend fun getMovieStreams(tmdbId: Int): ProviderResult
    suspend fun getEpisodeStreams(tmdbId: Int, season: Int, episode: Int): ProviderResult
    suspend fun healthCheck(): Boolean
}
