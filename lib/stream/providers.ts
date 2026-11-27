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

export function getProviderName(provider: StreamProviderKey) {
  return STREAM_PROVIDERS[provider].name
}
