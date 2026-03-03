export const VIDSRC_BASE = "https://vidsrc.to"

export function getMovieStreamUrl(tmdbId: number): string {
  return `${VIDSRC_BASE}/embed/movie/${tmdbId}`
}

export function getTVStreamUrl(tmdbId: number, season: number, episode: number): string {
  return `${VIDSRC_BASE}/embed/tv/${tmdbId}/${season}/${episode}`
}

export function getMovieEmbedUrl(tmdbId: number): string {
  return `https://vidsrc.me/embed/${tmdbId}`
}

export function getTVEmbedUrl(tmdbId: number, season: number, episode: number): string {
  return `https://vidsrc.me/embed/${tmdbId}-${season}-${episode}`
}

export type StreamQuality = "1080p" | "720p" | "480p" | "360p" | "auto"

export interface StreamSource {
  url: string
  quality: StreamQuality
  type: "iframe" | "hls" | "mp4"
}

export async function getStreamSource(
  tmdbId: number,
  mediaType: "movie" | "tv",
  season?: number,
  episode?: number
): Promise<StreamSource> {
  if (mediaType === "movie") {
    return {
      url: getMovieStreamUrl(tmdbId),
      quality: "auto",
      type: "iframe",
    }
  } else {
    return {
      url: getTVStreamUrl(tmdbId, season || 1, episode || 1),
      quality: "auto",
      type: "iframe",
    }
  }
}

export interface WatchItem {
  tmdbId: number
  mediaType: "movie" | "tv"
  title: string
  poster?: string | null
  backdrop?: string | null
  season?: number
  episode?: number
  episodeName?: string
}

export function createWatchItem(
  tmdbId: number,
  mediaType: "movie" | "tv",
  title: string,
  poster?: string | null,
  backdrop?: string | null,
  season?: number,
  episode?: number,
  episodeName?: string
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
  }
}
