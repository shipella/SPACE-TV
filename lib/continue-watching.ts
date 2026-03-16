import type { TMDBMovie } from "@/lib/tmdb"
import { formatClockTime } from "@/lib/stream/progress"

export interface ContinueWatchingItem {
  item: TMDBMovie
  progress: number
  progressText: string
}

export function getContinueWatchingItems(pool: TMDBMovie[]) {
  if (typeof window === "undefined") return [] as ContinueWatchingItem[]

  const byId = new Map(pool.map((item) => [item.id, item]))
  const entries: ContinueWatchingItem[] = []

  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index)
    if (!key || !key.startsWith("continue:")) continue
    try {
      const raw = window.localStorage.getItem(key)
      if (!raw) continue
      const parsed = JSON.parse(raw) as { tmdbId: number; progressSeconds: number; durationSeconds: number }
      const item = byId.get(parsed.tmdbId)
      if (!item || !parsed.durationSeconds) continue
      const progress = Math.max(0, Math.min(1, parsed.progressSeconds / parsed.durationSeconds))
      if (progress <= 0.03 || progress >= 0.95) continue
      entries.push({
        item,
        progress,
        progressText: formatClockTime(parsed.progressSeconds),
      })
    } catch {
      // ignore invalid progress
    }
  }

  return entries.slice(0, 6)
}
