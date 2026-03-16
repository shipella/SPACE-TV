import { STREAM_PROVIDERS, type StreamProviderKey } from "@/config/streamProviders"

export interface ProviderRequestInput {
  mediaType: "movie" | "tv" | "anime"
  tmdbId: number
  season?: number
  episode?: number
  animeNumber?: number
  animeVariant?: "sub" | "dub"
  animeFallback?: boolean
}

export interface ProviderAttempt {
  provider: StreamProviderKey
  url: string
  mediaType: "movie" | "tv" | "anime"
  tmdbId: number
  season?: number
  episode?: number
  animeNumber?: number
  animeVariant?: "sub" | "dub"
  animeFallback?: boolean
}

export function getProviderAttempts(input: ProviderRequestInput): ProviderAttempt[] {
  return [
    {
      provider: "vidlink",
      url: input.mediaType === "movie"
        ? STREAM_PROVIDERS.vidlink.movie(input.tmdbId)
        : input.mediaType === "tv"
          ? STREAM_PROVIDERS.vidlink.tv(input.tmdbId, input.season || 1, input.episode || 1)
          : STREAM_PROVIDERS.vidlink.anime(input.tmdbId, input.animeNumber || 1, input.animeVariant || "sub", input.animeFallback),
      mediaType: input.mediaType,
      tmdbId: input.tmdbId,
      season: input.season,
      episode: input.episode,
      animeNumber: input.animeNumber,
      animeVariant: input.animeVariant,
      animeFallback: input.animeFallback,
    },
  ]
}

export function getProviderName(_provider: StreamProviderKey) {
  return STREAM_PROVIDERS.vidlink.name
}
