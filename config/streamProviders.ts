export type StreamProviderKey = "torrent" | "vidapi" | "cinesrc"

export interface StreamProviderConfig {
  key: StreamProviderKey
  name: string
  priority: number
  enabled: boolean
  movie: (tmdbId: number) => string
  tv: (tmdbId: number, season: number, episode: number) => string
  anime: (tmdbId: number, number: number, subOrDub: "sub" | "dub", season?: number, fallback?: boolean) => string
  approvedHosts: string[]
  approvedRedirectHosts: string[]
}

export const STREAM_PROVIDERS: Record<StreamProviderKey, StreamProviderConfig> = {
  torrent: {
    key: "torrent",
    name: "Torrent",
    priority: -1,
    enabled: true,
    movie: (_tmdbId: number) => `http://127.0.0.1:8090/stream`,
    tv: (_tmdbId: number, _season: number, _episode: number) => `http://127.0.0.1:8090/stream`,
    anime: (_tmdbId: number, _number: number, _subOrDub: "sub" | "dub", _season?: number, _fallback?: boolean) => `http://127.0.0.1:8090/stream`,
    approvedHosts: ["127.0.0.1", "localhost"],
    approvedRedirectHosts: [],
  },
  vidapi: {
    key: "vidapi",
    name: "VidAPI",
    priority: 2,
    enabled: true,
    movie: (tmdbId: number) => `https://vaplayer.ru/embed/movie/${tmdbId}`,
    tv: (tmdbId: number, season: number, episode: number) => `https://vaplayer.ru/embed/tv/${tmdbId}/${season}/${episode}`,
    anime: (tmdbId: number, _number: number, _subOrDub: "sub" | "dub", season?: number) => `https://vaplayer.ru/embed/tv/${tmdbId}/${season || 1}/1`,
    approvedHosts: ["vaplayer.ru", "vidapi.ru", "vidapi.xyz"],
    approvedRedirectHosts: ["vaplayer.ru"],
  },
  cinesrc: {
    key: "cinesrc",
    name: "CineSrc",
    priority: 3,
    enabled: true,
    movie: (tmdbId: number) => `https://cinesrc.st/embed/movie/${tmdbId}`,
    tv: (tmdbId: number, season: number, episode: number) => `https://cinesrc.st/embed/tv/${tmdbId}?s=${season}&e=${episode}`,
    anime: (tmdbId: number, _number: number, _subOrDub: "sub" | "dub", season?: number) => `https://cinesrc.st/embed/tv/${tmdbId}?s=${season || 1}&e=1`,
    approvedHosts: ["cinesrc.st"],
    approvedRedirectHosts: ["cinesrc.st"],
  },
}

export const PROVIDER_PRIORITY: StreamProviderKey[] = ["vidapi", "cinesrc", "torrent"]

export const ALLOWED_STREAM_HOSTS = [
  ...STREAM_PROVIDERS.torrent.approvedHosts,
  ...STREAM_PROVIDERS.vidapi.approvedHosts,
  ...STREAM_PROVIDERS.cinesrc.approvedHosts,
]
export const APPROVED_REDIRECT_HOSTS: string[] = [
  ...STREAM_PROVIDERS.torrent.approvedRedirectHosts,
  ...STREAM_PROVIDERS.vidapi.approvedRedirectHosts,
  ...STREAM_PROVIDERS.cinesrc.approvedRedirectHosts,
]
