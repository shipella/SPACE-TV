import { STREAM_PROVIDERS } from "@/config/streamProviders"
import { getProviderName as getConfigProviderName } from "@/lib/stream/providers"

export type StreamProviderId = "VIDLINK"

export interface StreamProviderOption {
  id: StreamProviderId
  name: string
  kind: "system"
  aliases: string[]
}

export const DEFAULT_MOVIE_PROVIDER: StreamProviderId = "VIDLINK"
export const DEFAULT_TV_PROVIDER: StreamProviderId = "VIDLINK"

export function getVidlinkMovie(tmdbId: string | number) {
  return STREAM_PROVIDERS.vidlink.movie(Number(tmdbId))
}

export function getVidlinkEpisode(tmdbId: string | number, season: number, episode: number) {
  return STREAM_PROVIDERS.vidlink.tv(Number(tmdbId), season, episode)
}

export const STREAM_PROVIDER_OPTIONS: StreamProviderOption[] = [
  {
    id: "VIDLINK",
    name: STREAM_PROVIDERS.vidlink.name,
    kind: "system",
    aliases: [...STREAM_PROVIDERS.vidlink.approvedHosts, ...STREAM_PROVIDERS.vidlink.approvedRedirectHosts],
  },
]

export function getProviderName(_provider: StreamProviderId) {
  return getConfigProviderName("vidlink")
}

export function normalizeProviderPreference(_value?: string | null): StreamProviderId {
  return "VIDLINK"
}

export function detectStreamProvider(_url: string, _fallback: StreamProviderId = "VIDLINK"): StreamProviderId {
  return "VIDLINK"
}

export function isDirectStreamUrl(url: string) {
  return /\.(m3u8|mp4|m4v|webm)(\?|#|$)/i.test(url)
}
