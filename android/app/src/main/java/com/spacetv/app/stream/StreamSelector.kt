package com.spacetv.app.stream

import com.spacetv.app.stream.model.StreamFormat
import com.spacetv.app.stream.model.StreamSource

class StreamSelector {
    companion object {
        private val PREFERRED_ORDER = listOf(
            StreamFormat.HLS, StreamFormat.DASH, StreamFormat.MP4,
            StreamFormat.WEBM, StreamFormat.MKV, StreamFormat.UNKNOWN
        )
    }

    fun selectBest(streams: List<StreamSource>): StreamSource? {
        val valid = streams.filter { it.isValid() }
        if (valid.isEmpty()) return null
        return valid.sortedWith(
            compareByDescending<StreamSource> { PREFERRED_ORDER.indexOf(it.format).let { i -> if (i >= 0) PREFERRED_ORDER.size - i else 0 } }
                .thenByDescending { it.qualityRank }
                .thenByDescending { it.isDirect }
        ).first()
    }

    fun selectByFormat(streams: List<StreamSource>, format: StreamFormat): StreamSource? {
        return streams.filter { it.format == format && it.isValid() }.maxByOrNull { it.qualityRank }
    }
}
