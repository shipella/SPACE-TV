import { discoverMovies, discoverTV, type TMDBMovie } from "@/lib/tmdb"

function dedupe(items: TMDBMovie[]) {
  const seen = new Set<number>()
  return items.filter((item) => {
    if (seen.has(item.id)) return false
    seen.add(item.id)
    return true
  })
}

export async function getTopAnime(page: number = 1): Promise<TMDBMovie[]> {
  const [tv, movies] = await Promise.all([
    discoverTV({
      page: String(page),
      with_genres: "16,10759",
      with_original_language: "ja",
      sort_by: "popularity.desc",
      vote_count_gte: "20",
    }).catch(() => ({ results: [] as TMDBMovie[] })),
    discoverMovies({
      page: String(page),
      with_genres: "16",
      with_original_language: "ja",
      sort_by: "popularity.desc",
      vote_count_gte: "20",
    }).catch(() => ({ results: [] as TMDBMovie[] })),
  ])

  return dedupe([
    ...tv.results.map((item) => ({ ...item, media_type: "anime" })),
    ...movies.results.map((item) => ({ ...item, media_type: "movie" })),
  ]).slice(0, 24)
}
