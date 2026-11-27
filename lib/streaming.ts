import {
  getProviderUrl,
  STREAM_PROVIDER_OPTIONS,
  type StreamProviderId,
} from "@/services/streamProviders"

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
}

export const STREAM_PROVIDERS = STREAM_PROVIDER_OPTIONS.map((provider) => ({
  id: provider.id,
  name: provider.name,
}))

export function getStreamUrlByProvider(
  tmdbId: number,
  mediaType: "movie" | "tv" | "anime",
  provider: StreamProvider,
  season?: number,
  episode?: number,
) {
  return getProviderUrl(provider, tmdbId, mediaType === "anime" ? "tv" : mediaType, season, episode)
}

export async function getStreamSource(
  tmdbId: number,
  mediaType: "movie" | "tv" | "anime",
  season?: number,
  episode?: number,
  provider: StreamProvider = mediaType === "movie" ? "CINESTREAM" : "WEBTOR",
): Promise<StreamSource> {
  const url = getStreamUrlByProvider(tmdbId, mediaType, provider, season, episode)
  const providerName = STREAM_PROVIDERS.find((item) => item.id === provider)?.name || provider

  return {
    url,
    quality: "auto",
    type: "iframe",
    provider,
    providerName,
  }
}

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
    queue,
  }
}
