package com.spacetv.app.stream.model

data class ProviderError(
    val provider: String,
    val code: ProviderErrorCode,
    override val message: String,
    override val cause: Throwable? = null
) : Exception("[$provider] ${code.name}: $message", cause)

enum class ProviderErrorCode {
    NOT_FOUND, NO_STREAM, NETWORK_ERROR, TIMEOUT,
    INVALID_RESPONSE, UNSUPPORTED, PROVIDER_UNAVAILABLE,
    RATE_LIMITED, UNKNOWN
}
