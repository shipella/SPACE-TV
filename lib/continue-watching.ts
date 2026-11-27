import { getMovieDetails, getTVDetails, type TMDBMovie } from "@/lib/tmdb"
import { formatClockTime } from "@/lib/stream/progress"

export interface ContinueWatchingItem {
  item: TMDBMovie
  progress: number
  progressText: string
  lastPlayedAt?: number
  record?: ContinueWatchingRecord
}

export interface ContinueWatchingRecord {
  tmdbId: number
  mediaType: "movie" | "tv" | "anime"
  season?: number
  episode?: number
  animeNumber?: number
  animeVariant?: "sub" | "dub"
  progressSeconds: number
  durationSeconds: number
  lastPlayedAt: number
}

function parseContinueRecords() {
  if (typeof window === "undefined") return [] as ContinueWatchingRecord[]

  const records: ContinueWatchingRecord[] = []

  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index)
    if (!key || !key.startsWith("continue:")) continue
    try {
      const raw = window.localStorage.getItem(key)
      if (!raw) continue
      const parsed = JSON.parse(raw) as ContinueWatchingRecord
      const progress = parsed.durationSeconds ? parsed.progressSeconds / parsed.durationSeconds : 0
      if (!parsed.tmdbId || !parsed.durationSeconds || progress <= 0.03 || progress >= 0.95) continue
      records.push(parsed)
    } catch {
      // ignore invalid progress
    }
  }

  return records.sort((left, right) => (right.lastPlayedAt || 0) - (left.lastPlayedAt || 0))
}

export function getContinueWatchingItems(pool: TMDBMovie[]) {
  const byId = new Map(pool.map((item) => [item.id, item]))
  return parseContinueRecords()
    .map((parsed) => {
      const item = byId.get(parsed.tmdbId)
      if (!item) return null
      const progress = Math.max(0, Math.min(1, parsed.progressSeconds / parsed.durationSeconds))
      return {
        item,
        progress,
        progressText: formatClockTime(parsed.progressSeconds),
        lastPlayedAt: parsed.lastPlayedAt,
        record: parsed,
      }
    })
    .filter(Boolean)
    .slice(0, 10) as ContinueWatchingItem[]
}

export async function getResolvedContinueWatchingItems() {
  const records = parseContinueRecords()
  const seen = new Set<number>()
  const entries = await Promise.all(
    records.map(async (record) => {
      if (seen.has(record.tmdbId)) return null
      seen.add(record.tmdbId)

      try {
        const detail = record.mediaType === "tv"
          ? await getTVDetails(record.tmdbId)
          : record.mediaType === "movie"
            ? await getMovieDetails(record.tmdbId)
            : await getTVDetails(record.tmdbId).catch(() => getMovieDetails(record.tmdbId))

        const item: TMDBMovie = {
          id: detail.id,
          title: detail.title || detail.name || "Untitled",
          name: detail.name,
          overview: detail.overview,
          poster_path: detail.poster_path,
          backdrop_path: detail.backdrop_path,
          release_date: detail.release_date,
          first_air_date: detail.first_air_date,
          vote_average: detail.vote_average,
          genre_ids: detail.genres.map((genre) => genre.id),
          media_type: record.mediaType === "anime" ? "anime" : detail.first_air_date ? "tv" : "movie",
        }

        return {
          item,
          progress: Math.max(0, Math.min(1, record.progressSeconds / record.durationSeconds)),
          progressText: formatClockTime(record.progressSeconds),
          lastPlayedAt: record.lastPlayedAt,
          record,
        }
      } catch {
        return null
      }
    }),
  )

  return entries.filter(Boolean).slice(0, 10) as ContinueWatchingItem[]
}
