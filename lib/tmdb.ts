const TMDB_API_KEY = process.env.NEXT_PUBLIC_TMDB_API_KEY || "CONFIGURE_YOUR_API_KEY"
const BASE_URL = "https://api.themoviedb.org/3"
const IMG_BASE = "https://image.tmdb.org/t/p"

export const tmdbImg = (path: string | null | undefined, size: string = "w500") =>
  path ? `${IMG_BASE}/${size}${path}` : null

// Genre ID to name mapping (TMDB standard)
export const GENRE_MAP: Record<number, string> = {
  28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy",
  80: "Crime", 99: "Documentary", 18: "Drama", 10751: "Family",
  14: "Fantasy", 36: "History", 27: "Horror", 10402: "Music",
  9648: "Mystery", 10749: "Romance", 878: "Sci-Fi", 10770: "TV Movie",
  53: "Thriller", 10752: "War", 37: "Western",
  // TV genres
  10759: "Action", 10762: "Kids", 10763: "News", 10764: "Reality",
  10765: "Sci-Fi", 10766: "Soap", 10767: "Talk", 10768: "Politics",
}

// Map genre name to CSS class
export function genreTagClass(genre: string): string {
  const lower = genre.toLowerCase()
  if (lower.includes("action")) return "tag-action"
  if (lower.includes("comedy")) return "tag-comedy"
  if (lower.includes("drama")) return "tag-drama"
  if (lower.includes("adventure")) return "tag-adventure"
  if (lower.includes("fantasy")) return "tag-fantasy"
  if (lower.includes("horror")) return "tag-horror"
  if (lower.includes("romance")) return "tag-romance"
  if (lower.includes("sci")) return "tag-scifi"
  if (lower.includes("thriller")) return "tag-thriller"
  if (lower.includes("crime")) return "tag-crime"
  if (lower.includes("animat")) return "tag-animation"
  if (lower.includes("documentary")) return "tag-documentary"
  return "tag-default"
}

export function getGenreNames(genreIds: number[]): string[] {
  return genreIds.map(id => GENRE_MAP[id]).filter(Boolean)
}

export interface TMDBMovie {
  id: number
  title: string
  name?: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  release_date?: string
  first_air_date?: string
  vote_average: number
  genre_ids: number[]
  media_type?: string
  popularity?: number
}

export interface TMDBDetail {
  id: number
  title?: string
  name?: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  release_date?: string
  first_air_date?: string
  vote_average: number
  runtime?: number
  episode_run_time?: number[]
  number_of_seasons?: number
  number_of_episodes?: number
  genres: { id: number; name: string }[]
  budget?: number
  revenue?: number
  credits?: {
    cast: { id: number; name: string; character: string; profile_path: string | null }[]
    crew: { id: number; name: string; job: string }[]
  }
  seasons?: {
    id: number
    name: string
    season_number: number
    episode_count: number
    poster_path: string | null
    air_date?: string
  }[]
  videos?: {
    results: { key: string; site: string; type: string; name: string }[]
  }
  created_by?: { id: number; name: string }[]
}

export interface TMDBExternalIds {
  imdb_id?: string
}

export interface TMDBSearchResult {
  page: number
  total_results: number
  total_pages: number
  results: TMDBMovie[]
}

export interface PersonCredit {
  id: number
  media_type: "movie" | "tv"
  title?: string
  name?: string
  character?: string
  job?: string
  poster_path: string | null
  release_date?: string
  first_air_date?: string
  vote_average: number
  vote_count?: number
  popularity: number
}

export interface PersonDetails {
  id: number
  name: string
  biography?: string
  profile_path: string | null
  known_for_department?: string
  combined_credits?: { cast: PersonCredit[]; crew: PersonCredit[] }
}

async function tmdbFetch<T>(endpoint: string, params: Record<string, string> = {}): Promise<T> {
  const searchParams = new URLSearchParams({ api_key: TMDB_API_KEY, ...params })
  const res = await fetch(`${BASE_URL}${endpoint}?${searchParams}`)
  if (!res.ok) throw new Error(`TMDB Error: ${res.statusText}`)
  return res.json()
}

export async function getTrending(
  mediaType: "movie" | "tv" | "all" = "all",
  timeWindow: "day" | "week" = "week"
): Promise<TMDBMovie[]> {
  const data = await tmdbFetch<{ results: TMDBMovie[] }>(`/trending/${mediaType}/${timeWindow}`)
  return data.results
}

export async function searchMulti(query: string, page: number = 1): Promise<TMDBSearchResult> {
  return tmdbFetch<TMDBSearchResult>("/search/multi", { query, page: String(page) })
}

export async function discoverMovies(params: Record<string, string> = {}): Promise<TMDBSearchResult> {
  return tmdbFetch<TMDBSearchResult>("/discover/movie", params)
}

export async function discoverTV(params: Record<string, string> = {}): Promise<TMDBSearchResult> {
  return tmdbFetch<TMDBSearchResult>("/discover/tv", params)
}

export const WATCH_PROVIDERS: { id: number; label: string }[] = [
  { id: 8, label: "Netflix" },
  { id: 9, label: "Amazon" },
  { id: 337, label: "Disney+" },
  { id: 1899, label: "Max" },
]

export async function discoverByProvider(params: Record<string, string> = {}): Promise<TMDBSearchResult> {
  return tmdbFetch<TMDBSearchResult>("/discover/tv", {
    watch_region: "US",
    ...params,
  })
}

export async function discoverRecent(params: Record<string, string> = {}): Promise<TMDBSearchResult> {
  return tmdbFetch<TMDBSearchResult>("/discover/movie", {
    sort_by: "primary_release_date.desc",
    "vote_count.gte": "50",
    ...params,
  })
}

export async function getMovieDetails(id: number): Promise<TMDBDetail> {
  return tmdbFetch<TMDBDetail>(`/movie/${id}`, { append_to_response: "credits,videos" })
}

export async function getTVDetails(id: number): Promise<TMDBDetail> {
  return tmdbFetch<TMDBDetail>(`/tv/${id}`, { append_to_response: "credits,videos" })
}

export async function getTVExternalIds(id: number): Promise<TMDBExternalIds> {
  return tmdbFetch<TMDBExternalIds>(`/tv/${id}/external_ids`)
}

export async function getPopularMovies(page: number = 1): Promise<TMDBMovie[]> {
  const data = await tmdbFetch<{ results: TMDBMovie[] }>("/movie/popular", { page: String(page) })
  return data.results
}

export async function getPopularTV(page: number = 1): Promise<TMDBMovie[]> {
  const data = await tmdbFetch<{ results: TMDBMovie[] }>("/tv/popular", { page: String(page) })
  return data.results
}

export async function getNowPlayingMovies(page: number = 1): Promise<TMDBMovie[]> {
  const data = await tmdbFetch<{ results: TMDBMovie[] }>("/movie/now_playing", { page: String(page) })
  return data.results
}

export async function getTopRatedMovies(): Promise<TMDBMovie[]> {
  const data = await tmdbFetch<{ results: TMDBMovie[] }>("/movie/top_rated")
  return data.results
}

export async function getTopRatedTV(): Promise<TMDBMovie[]> {
  const data = await tmdbFetch<{ results: TMDBMovie[] }>("/tv/top_rated")
  return data.results
}

export async function getAiringTodayTV(): Promise<TMDBMovie[]> {
  const data = await tmdbFetch<{ results: TMDBMovie[] }>("/tv/airing_today")
  return data.results
}

export async function getUpcomingMovies(): Promise<TMDBMovie[]> {
  const data = await tmdbFetch<{ results: TMDBMovie[] }>("/movie/upcoming")
  return data.results
}

export function getDirector(detail: TMDBDetail): string {
  if (detail.created_by && detail.created_by.length > 0) return detail.created_by[0].name
  const director = detail.credits?.crew?.find((c) => c.job === "Director")
  return director?.name || "Unknown"
}

export function getRuntime(detail: TMDBDetail): string {
  if (detail.runtime) {
    const hours = Math.floor(detail.runtime / 60)
    const mins = detail.runtime % 60
    return hours > 0 ? `${hours}h ${mins}m` : `${mins} min`
  }
  if (detail.episode_run_time && detail.episode_run_time.length > 0) return `${detail.episode_run_time[0]} min`
  return ""
}

export function getTrailerKey(detail: TMDBDetail): string | null {
  const results = detail.videos?.results
  if (!results) return null

  const shortsPattern = /short|#shorts|clip|scene|fancam|compilation/i
  const officialPattern = /official/i

  const candidates = results.filter(
    (v) => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser") && v.key && !shortsPattern.test(v.name)
  )

  const officialTrailers = candidates.filter(
    (v) => v.type === "Trailer" && officialPattern.test(v.name)
  )
  if (officialTrailers.length > 0) return officialTrailers[0].key

  const allTrailers = candidates.filter((v) => v.type === "Trailer")
  if (allTrailers.length > 0) return allTrailers[0].key

  const officialTeasers = candidates.filter(
    (v) => v.type === "Teaser" && officialPattern.test(v.name)
  )
  if (officialTeasers.length > 0) return officialTeasers[0].key

  const allTeasers = candidates.filter((v) => v.type === "Teaser")
  if (allTeasers.length > 0) return allTeasers[0].key

  return null
}

export function getReleaseYear(item: TMDBMovie): string {
  const date = item.release_date || item.first_air_date
  return date ? date.split("-")[0] : ""
}

export function isNewRelease(item: TMDBMovie): boolean {
  const date = item.release_date || item.first_air_date
  if (!date) return false
  const releaseDate = new Date(date)
  const threeMonthsAgo = new Date()
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3)
  return releaseDate >= threeMonthsAgo
}

export async function matchChannelToTMDB(channelName: string): Promise<TMDBMovie | null> {
  const cleaned = channelName
    .replace(/\b(HD|SD|FHD|UHD|4K|H\.?265|HEVC|720p|1080p)\b/gi, "")
    .replace(/\s*[\[\(].*?[\]\)]\s*/g, "")
    .replace(/\s*\|.*$/g, "")
    .replace(/^(US|UK|CA|AU|FR|DE|IT|ES|TR)[\s:-]+/i, "")
    .trim()
  if (cleaned.length < 2) return null
  try {
    const data = await searchMulti(cleaned)
    return data.results[0] || null
  } catch {
    return null
  }
}

const YOUTUBE_API_KEY = "CONFIGURE_YOUR_API_KEY"
const YOUTUBE_BASE_URL = "https://www.googleapis.com/youtube/v3"

export interface YouTubeVideo {
  id: { videoId: string }
  snippet: {
    title: string
    thumbnails: {
      medium?: { url: string }
      high?: { url: string }
    }
  }
}

export interface YouTubeSearchResult {
  items: YouTubeVideo[]
}

export async function searchYouTubeTrailer(title: string, isTV: boolean = false): Promise<string | null> {
  try {
    const query = isTV
      ? `"${title}" official trailer`
      : `"${title}" movie official trailer`
    const params = new URLSearchParams({
      part: "snippet",
      maxResults: "5",
      q: query,
      type: "video",
      videoEmbeddable: "true",
      videoSyndicated: "true",
      key: YOUTUBE_API_KEY,
    })
    const res = await fetch(`${YOUTUBE_BASE_URL}/search?${params}`)
    if (!res.ok) return null
    const data: YouTubeSearchResult = await res.json()

    const officialTrailerRe = /official trailer/i
    const trailerRe = /trailer/i
    const shortsRe = /short|#shorts|clip|scene|teaser|fancam/i
    const penaltyRe = /short|#shorts|clip|scene/i

    if (!data.items || data.items.length === 0) return null

    let bestItem: YouTubeVideo | null = null
    let bestScore = -Infinity

    for (const item of data.items) {
      if (!item.id.videoId) continue
      const t = item.snippet.title.toLowerCase()
      let score = 0
      if (officialTrailerRe.test(t)) score += 3
      else if (trailerRe.test(t)) score += 2
      if (!shortsRe.test(t)) score += 1
      if (penaltyRe.test(t)) score -= 2
      if (score > bestScore) {
        bestScore = score
        bestItem = item
      }
    }

    if (bestItem && bestScore >= 0) return bestItem.id.videoId

    // Last resort: first embeddable item with a videoId
    const fallback = data.items.find((i) => i.id.videoId)
    if (fallback) return fallback.id.videoId

    return null
  } catch {
    return null
  }
}

export async function getMovieRecommendations(id: number): Promise<TMDBMovie[]> {
  const data = await tmdbFetch<{ results: TMDBMovie[] }>(`/movie/${id}/recommendations`)
  return data.results
}

export async function getTVRecommendations(id: number): Promise<TMDBMovie[]> {
  const data = await tmdbFetch<{ results: TMDBMovie[] }>(`/tv/${id}/recommendations`)
  return data.results
}

export async function getMovieSimilar(id: number): Promise<TMDBMovie[]> {
  const data = await tmdbFetch<{ results: TMDBMovie[] }>(`/movie/${id}/similar`)
  return data.results
}

export async function getTVSimilar(id: number): Promise<TMDBMovie[]> {
  const data = await tmdbFetch<{ results: TMDBMovie[] }>(`/tv/${id}/similar`)
  return data.results
}

export interface TVSeasonDetail {
  id: number
  name: string
  overview: string
  season_number: number
  episodes: {
    id: number
    name: string
    overview: string
    still_path: string | null
    episode_number: number
    season_number: number
    runtime: number | null
    air_date: string
    vote_average: number
  }[]
}

export async function getTVSeasonDetails(id: number, seasonNumber: number): Promise<TVSeasonDetail> {
  return tmdbFetch<TVSeasonDetail>(`/tv/${id}/season/${seasonNumber}`)
}

export interface TMDBCast {
  id: number
  name: string
  character: string
  profile_path: string | null
  known_for_department: string
}

export async function getMovieCast(id: number): Promise<TMDBCast[]> {
  const data = await tmdbFetch<{ cast: TMDBCast[] }>(`/movie/${id}/credits`)
  return data.cast.slice(0, 20)
}

export async function getTVCast(id: number): Promise<TMDBCast[]> {
  const data = await tmdbFetch<{ cast: TMDBCast[] }>(`/tv/${id}/credits`)
  return data.cast.slice(0, 20)
}

export interface Genre {
  id: number
  name: string
}

export async function getMovieGenres(): Promise<Genre[]> {
  const data = await tmdbFetch<{ genres: Genre[] }>("/genre/movie/list")
  return data.genres
}

export async function getTVGenres(): Promise<Genre[]> {
  const data = await tmdbFetch<{ genres: Genre[] }>("/genre/tv/list")
  return data.genres
}

export async function searchMovies(query: string, page: number = 1): Promise<TMDBSearchResult> {
  return tmdbFetch<TMDBSearchResult>("/search/movie", { query, page: String(page) })
}

export async function searchTV(query: string, page: number = 1): Promise<TMDBSearchResult> {
  return tmdbFetch<TMDBSearchResult>("/search/tv", { query, page: String(page) })
}

export async function searchPerson(query: string, page: number = 1): Promise<{ page: number; results: { id: number; name: string; profile_path: string | null; known_for: TMDBMovie[] }[] }> {
  return tmdbFetch("/search/person", { query, page: String(page) })
}

export async function getPersonDetails(id: number): Promise<PersonDetails> {
  return tmdbFetch<PersonDetails>(`/person/${id}`, { append_to_response: "combined_credits" })
}

export function isMovie(item: TMDBMovie | TMDBDetail): boolean {
  return "title" in item && !("name" in item && "first_air_date" in item)
}

export function isTVShow(item: TMDBMovie | TMDBDetail): boolean {
  return "name" in item && ("first_air_date" in item || "number_of_seasons" in item)
}

export function getMediaType(item: TMDBMovie | TMDBDetail): "movie" | "tv" {
  return isTVShow(item) ? "tv" : "movie"
}

export function getTitle(item: TMDBMovie | TMDBDetail): string {
  return item.title || item.name || ""
}

export function getPoster(item: TMDBMovie | TMDBDetail, size: string = "w500"): string | null {
  return tmdbImg(item.poster_path, size)
}

export function getBackdrop(item: TMDBMovie | TMDBDetail, size: string = "w1280"): string | null {
  return tmdbImg(item.backdrop_path, size)
}
