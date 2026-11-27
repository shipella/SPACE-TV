package com.spacetv.app.stream.model

sealed class ProviderResult {
    data class Success(
        val provider: String,
        val streams: List<StreamSource>
    ) : ProviderResult()

    data class Failure(
        val provider: String,
        val error: ProviderError
    ) : ProviderResult()

    val isSuccess: Boolean get() = this is Success
    val isFailure: Boolean get() = this is Failure

    fun getOrNull(): List<StreamSource>? = when (this) {
        is Success -> streams
        is Failure -> null
    }

    fun exceptionOrNull(): ProviderError? = when (this) {
        is Success -> null
        is Failure -> error
    }
}
