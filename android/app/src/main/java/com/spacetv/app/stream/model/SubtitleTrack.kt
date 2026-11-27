package com.spacetv.app.stream.model

data class SubtitleTrack(
    val url: String,
    val language: String? = null,
    val label: String? = null,
    val format: SubtitleFormat = SubtitleFormat.UNKNOWN
) {
    enum class SubtitleFormat(val extension: String) {
        VTT(".vtt"),
        SRT(".srt"),
        ASS(".ass"),
        UNKNOWN("");

        companion object {
            fun fromUrl(url: String): SubtitleFormat {
                val lower = url.lowercase()
                return when {
                    lower.endsWith(".vtt") -> VTT
                    lower.endsWith(".srt") -> SRT
                    lower.endsWith(".ass") || lower.endsWith(".ssa") -> ASS
                    else -> UNKNOWN
                }
            }
        }
    }
}
