export type StreamProviderId = "CINESTREAM" | "WEBTOR"

export interface StreamProviderOption {
  id: StreamProviderId
  name: string
}

export const STREAM_PROVIDER_OPTIONS: StreamProviderOption[] = [
  { id: "CINESTREAM", name: "CineStream" },
  { id: "WEBTOR", name: "Webtor" },
]

export function getProviderUrl(
  provider: StreamProviderId,
  tmdbId: string | number,
  mediaType: "movie" | "tv",
  season?: number,
  episode?: number,
) {
  if (provider === "CINESTREAM" || mediaType === "movie") {
    return `https://cinestream-api.p.rapidapi.com/player/${tmdbId}`
  }

  return `https://webtor.p.rapidapi.com/tv/${tmdbId}/${season || 1}/${episode || 1}`
}
