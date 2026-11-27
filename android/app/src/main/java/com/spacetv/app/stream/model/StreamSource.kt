package com.spacetv.app.stream.model

data class StreamSource(
    val provider: String,
    val url: String,
    val format: StreamFormat,
    val quality: String? = null,
    val label: String? = null,
    val headers: Map<String, String> = emptyMap(),
    val subtitles: List<SubtitleTrack> = emptyList(),
    val audioTracks: List<AudioTrack> = emptyList(),
    val expiresAt: Long? = null,
    val isDirect: Boolean = false,
    val tmdbId: Int = 0,
    val mediaType: MediaType = MediaType.MOVIE,
    val season: Int = 0,
    val episode: Int = 0
) {
    enum class MediaType {
        MOVIE, TV, ANIME
    }

    val isExpired: Boolean
        get() = expiresAt != null && System.currentTimeMillis() > expiresAt

    val qualityRank: Int
        get() = when (quality) {
            "2160p", "4K" -> 6
            "1440p", "1440" -> 5
            "1080p", "1080" -> 4
            "720p", "720" -> 3
            "480p", "480" -> 2
            "360p", "360" -> 1
            else -> 0
        }

    fun isValid(): Boolean {
        if (url.isBlank()) return false
        if (isExpired) return false
        try { java.net.URL(url) } catch (_: Exception) { return false }
        return true
    }
}
