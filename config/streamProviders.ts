export type StreamProviderKey = "vidlink"

export interface StreamProviderConfig {
  key: StreamProviderKey
  name: string
  priority: number
  enabled: boolean
  movie: (tmdbId: number) => string
  tv: (tmdbId: number, season: number, episode: number) => string
  anime: (malId: number, number: number, subOrDub: "sub" | "dub", fallback?: boolean) => string
  approvedHosts: string[]
  approvedRedirectHosts: string[]
}

export const STREAM_PROVIDERS: Record<StreamProviderKey, StreamProviderConfig> = {
  vidlink: {
    key: "vidlink",
    name: "VidLink",
    priority: 1,
    enabled: true,
    movie: (tmdbId: number) => `https://vidlink.pro/movie/${tmdbId}?player=jw&ref=mapple&autoplay=false&poster=false&title=false&primaryColor=ffffff&secondaryColor=6b7280&iconColor=ffffff`,
    tv: (tmdbId: number, season: number, episode: number) => `https://vidlink.pro/tv/${tmdbId}/${season}/${episode}?player=jw&ref=mapple&autoplay=false&poster=false&title=false&primaryColor=ffffff&secondaryColor=6b7280&iconColor=ffffff`,
    anime: (malId: number, number: number, subOrDub: "sub" | "dub", fallback: boolean = true) => `https://vidlink.pro/anime/${malId}/${number}/${subOrDub}?player=jw&ref=mapple&autoplay=false&poster=false&title=false&primaryColor=ffffff&secondaryColor=6b7280&iconColor=ffffff${fallback ? "&fallback=true" : ""}`,
    approvedHosts: ["vidlink.pro"],
    approvedRedirectHosts: [
      "p.10020.workers.dev",
      "workers.dev",
      "bronlexsky.live",
      "live",
      "site",
      "shop",
      "cc.2cdns.com",
      "2cdns.com",
      "cdn.jwplayer.com",
      "content.jwplatform.com",
      "image.tmdb.org",
      "wsrv.nl",
      "cdnjs.cloudflare.com",
      "fonts.googleapis.com",
      "fonts.gstatic.com",
      "gstatic.com",
      "googleapis.com",
      "premilkyway.com",
      "huntrexus.com",
    ],
  },
}

export const PROVIDER_PRIORITY: StreamProviderKey[] = ["vidlink"]

export const ALLOWED_STREAM_HOSTS = STREAM_PROVIDERS.vidlink.approvedHosts
export const APPROVED_REDIRECT_HOSTS = STREAM_PROVIDERS.vidlink.approvedRedirectHosts
