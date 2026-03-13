import { STREAM_PROVIDER_OPTIONS, type StreamProviderId } from "@/services/streamProviders"

export type StreamQuality = "1080p" | "720p" | "480p" | "360p" | "auto"
export type StreamProvider = StreamProviderId

export interface StreamSource {
  url: string
  quality: StreamQuality
  type: "iframe" | "hls" | "mp4"
  provider: StreamProvider
  providerName: string
}

export interface WatchItem {
  tmdbId: number
  mediaType: "movie" | "tv" | "anime"
  title: string
  poster?: string | null
  backdrop?: string | null
  season?: number
  episode?: number
  episodeName?: string
  animeNumber?: number
  animeVariant?: "sub" | "dub"
  animeFallback?: boolean
  queue?: WatchItem[]
  preferredProvider?: StreamProvider
}

export const STREAM_PROVIDERS = STREAM_PROVIDER_OPTIONS.map((provider) => ({
  id: provider.id,
  name: provider.name,
}))

export function createWatchItem(
  tmdbId: number,
  mediaType: "movie" | "tv" | "anime",
  title: string,
  poster?: string | null,
  backdrop?: string | null,
  season?: number,
  episode?: number,
  episodeName?: string,
  queue?: WatchItem[],
  preferredProvider?: StreamProvider,
  animeNumber?: number,
  animeVariant?: "sub" | "dub",
  animeFallback?: boolean,
): WatchItem {
  return {
    tmdbId,
    mediaType,
    title,
    poster,
    backdrop,
    season,
    episode,
    episodeName,
    animeNumber,
    animeVariant,
    animeFallback,
    queue,
    preferredProvider,
  }
}
