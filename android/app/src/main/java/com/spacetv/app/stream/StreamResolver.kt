package com.spacetv.app.stream

import com.spacetv.app.stream.model.StreamCandidate
import com.spacetv.app.stream.model.StreamSource

interface StreamResolver {
    suspend fun resolve(candidate: StreamCandidate): List<StreamSource>
    suspend fun validate(url: String): Boolean
}
