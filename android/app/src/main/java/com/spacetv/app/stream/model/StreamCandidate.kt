package com.spacetv.app.stream.model

data class StreamCandidate(
    val url: String,
    val provider: String,
    val format: StreamFormat = StreamFormat.fromUrl(url),
    val headers: Map<String, String> = emptyMap(),
    val embedHtml: String? = null,
    val requiresResolver: Boolean = false
)
