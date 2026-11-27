package com.spacetv.app.stream.model

enum class StreamFormat(val mimeType: String, val extension: String) {
    HLS("application/x-mpegURL", ".m3u8"),
    DASH("application/dash+xml", ".mpd"),
    MP4("video/mp4", ".mp4"),
    WEBM("video/webm", ".webm"),
    MKV("video/x-matroska", ".mkv"),
    UNKNOWN("application/octet-stream", "");

    companion object {
        fun fromUrl(url: String): StreamFormat {
            val lower = url.lowercase()
            return when {
                lower.contains(".m3u8") || lower.contains("mpegurl") -> HLS
                lower.contains(".mpd") || lower.contains("dash+xml") -> DASH
                lower.contains(".mp4") -> MP4
                lower.contains(".webm") -> WEBM
                lower.contains(".mkv") -> MKV
                else -> UNKNOWN
            }
        }

        fun fromMimeType(mimeType: String): StreamFormat {
            val lower = mimeType.lowercase()
            return when {
                lower.contains("mpegurl") || lower.contains("application/vnd.apple.mpegurl") -> HLS
                lower.contains("dash+xml") -> DASH
                lower.contains("video/mp4") -> MP4
                lower.contains("video/webm") -> WEBM
                lower.contains("x-matroska") -> MKV
                else -> UNKNOWN
            }
        }
    }
}
