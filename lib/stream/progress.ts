import type { WatchItem } from "@/lib/streaming"
import type { StreamProviderKey } from "@/config/streamProviders"

export interface PlaybackProgressRecord {
  tmdbId: number
  mediaType: "movie" | "tv" | "anime"
  season?: number
  episode?: number
  animeNumber?: number
  animeVariant?: "sub" | "dub"
  progressSeconds: number
  durationSeconds: number
  lastPlayedAt: number
  sourceProvider: StreamProviderKey
}

const PROGRESS_TTL = 24 * 60 * 60 * 1000

function getProgressKey(item: Pick<WatchItem, "tmdbId" | "mediaType" | "season" | "episode" | "animeNumber" | "animeVariant">) {
  return item.mediaType === "movie"
    ? `continue:movie:${item.tmdbId}`
    : item.mediaType === "tv"
      ? `continue:tv:${item.tmdbId}:${item.season || 1}:${item.episode || 1}`
      : `continue:anime:${item.tmdbId}:${item.animeNumber || 1}:${item.animeVariant || "sub"}`
}

export function loadPlaybackProgress(item: Pick<WatchItem, "tmdbId" | "mediaType" | "season" | "episode" | "animeNumber" | "animeVariant">) {
  if (typeof window === "undefined") return null

  try {
    const raw = window.localStorage.getItem(getProgressKey(item))
    if (!raw) return null

    const parsed = JSON.parse(raw) as PlaybackProgressRecord
    if (Date.now() - parsed.lastPlayedAt > PROGRESS_TTL) {
      window.localStorage.removeItem(getProgressKey(item))
      return null
    }

    if (!parsed.durationSeconds || parsed.progressSeconds <= 15) {
      return null
    }

    if (parsed.progressSeconds / parsed.durationSeconds >= 0.95) {
      window.localStorage.removeItem(getProgressKey(item))
      return null
    }

    return parsed
  } catch {
    return null
  }
}

export function savePlaybackProgress(record: PlaybackProgressRecord) {
  if (typeof window === "undefined") return

  try {
    window.localStorage.setItem(
      getProgressKey(record),
      JSON.stringify(record),
    )
  } catch {
    // ignore persistence issues
  }
}

export function clearPlaybackProgress(item: Pick<WatchItem, "tmdbId" | "mediaType" | "season" | "episode" | "animeNumber" | "animeVariant">) {
  if (typeof window === "undefined") return
  window.localStorage.removeItem(getProgressKey(item))
}

export function clearAllPlaybackProgress() {
  if (typeof window === "undefined") return

  const keysToRemove: string[] = []
  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index)
    if (!key) continue
    if (key.startsWith("continue:")) {
      keysToRemove.push(key)
    }
  }

  keysToRemove.forEach((key) => window.localStorage.removeItem(key))
}

export function formatClockTime(totalSeconds: number) {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return "0:00"

  const wholeSeconds = Math.floor(totalSeconds)
  const hours = Math.floor(wholeSeconds / 3600)
  const minutes = Math.floor((wholeSeconds % 3600) / 60)
  const seconds = wholeSeconds % 60

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
  }

  return `${minutes}:${String(seconds).padStart(2, "0")}`
}
