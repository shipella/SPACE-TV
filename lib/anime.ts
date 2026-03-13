import type { TMDBMovie } from "@/lib/tmdb"

interface MalAnimeNode {
  id: number
  title: string
  main_picture?: {
    medium?: string
    large?: string
  }
  synopsis?: string
  mean?: number
  popularity?: number
  start_date?: string
}

interface MalAnimeRankingItem {
  node: MalAnimeNode
}

interface MalAnimeRankingResponse {
  data: MalAnimeRankingItem[]
}

const MAL_BASE_URL = "https://api.myanimelist.net/v2"
const MAL_CLIENT_ID = process.env.NEXT_PUBLIC_MAL_CLIENT_ID || "SPACETV"

function mapAnime(node: MalAnimeNode): TMDBMovie {
  const poster = node.main_picture?.large || node.main_picture?.medium || null

  return {
    id: node.id,
    title: node.title,
    name: node.title,
    overview: node.synopsis || "",
    poster_path: poster,
    backdrop_path: poster,
    first_air_date: node.start_date || undefined,
    vote_average: node.mean || 0,
    genre_ids: [],
    media_type: "anime",
    popularity: node.popularity || 0,
  }
}

async function malFetch(pathname: string, params: Record<string, string> = {}) {
  const searchParams = new URLSearchParams(params)
  const response = await fetch(`${MAL_BASE_URL}${pathname}?${searchParams}`, {
    headers: {
      "X-MAL-CLIENT-ID": MAL_CLIENT_ID,
    },
  })

  if (!response.ok) {
    throw new Error(`Anime error: ${response.status}`)
  }

  return response.json() as Promise<MalAnimeRankingResponse>
}

export async function getTopAnime(page: number = 1): Promise<TMDBMovie[]> {
  const limit = 24
  const offset = (page - 1) * limit
  const data = await malFetch("/anime/ranking", {
    ranking_type: "bypopularity",
    limit: String(limit),
    offset: String(offset),
    fields: "id,title,main_picture,synopsis,mean,popularity,start_date",
  })

  return data.data.map((item) => mapAnime(item.node))
}
