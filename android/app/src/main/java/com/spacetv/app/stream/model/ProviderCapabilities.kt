package com.spacetv.app.stream.model

data class ProviderCapabilities(
    val movies: Boolean = false,
    val tvShows: Boolean = false,
    val episodes: Boolean = false,
    val subtitles: Boolean = false,
    val multipleQualities: Boolean = false,
    val hls: Boolean = false,
    val dash: Boolean = false,
    val mp4: Boolean = false
)
