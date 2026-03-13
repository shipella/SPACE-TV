import { supabase, type WatchHistory, type Favorite, type WatchPartyRoom } from "./supabase"

const ANONYMOUS_USER_ID = "anonymous"

function getFavoritesStorageKey(userId: string) {
  return `spacetv:favorites:${userId}`
}

function readLocalFavorites(userId: string): Favorite[] {
  if (typeof window === "undefined") return []

  try {
    const raw = localStorage.getItem(getFavoritesStorageKey(userId))
    return raw ? JSON.parse(raw) as Favorite[] : []
  } catch {
    return []
  }
}

function writeLocalFavorites(userId: string, favorites: Favorite[]) {
  if (typeof window === "undefined") return

  try {
    localStorage.setItem(getFavoritesStorageKey(userId), JSON.stringify(favorites))
  } catch {
    // ignore local persistence failures
  }
}

function getUserId(): string {
  let userId = localStorage.getItem("spacetv_user_id")
  if (!userId) {
    userId = `user_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
    localStorage.setItem("spacetv_user_id", userId)
  }
  return userId
}

export interface WatchHistoryItem extends WatchHistory {
  title?: string
  poster?: string
  backdrop?: string
  mediaType: "movie" | "tv"
}

export async function saveWatchProgress(
  tmdbId: number,
  mediaType: "movie" | "tv",
  progressSeconds: number,
  duration: number
): Promise<void> {
  const userId = getUserId()
  await supabase.from("watch_history").upsert(
    {
      user_id: userId,
      tmdb_id: tmdbId,
      media_type: mediaType,
      progress_seconds: Math.floor(progressSeconds),
      duration: Math.floor(duration),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,tmdb_id,media_type" }
  )
}

export async function getWatchHistory(limit: number = 20): Promise<WatchHistoryItem[]> {
  const userId = getUserId()
  const { data, error } = await supabase
    .from("watch_history")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(limit)

  if (error) {
    console.error("Failed to get watch history:", error)
    return []
  }

  return (data || []).map((item) => ({
    ...item,
    mediaType: item.media_type,
  }))
}

export async function getContinueWatching(limit: number = 10): Promise<WatchHistoryItem[]> {
  const userId = getUserId()
  const { data, error } = await supabase
    .from("watch_history")
    .select("*")
    .eq("user_id", userId)
    .gt("progress_seconds", 60)
    .order("updated_at", { ascending: false })
    .limit(limit * 2)

  if (error) {
    console.error("Failed to get continue watching:", error)
    return []
  }

  const items = (data || []).map((item) => ({
    ...item,
    mediaType: item.media_type,
  }))

  return items.filter(item => {
    const progressPercent = item.duration > 0 ? item.progress_seconds / item.duration : 0
    return progressPercent < 0.95 && progressPercent > 0.02
  }).slice(0, limit)
}

export async function removeFromHistory(
  tmdbId: number,
  mediaType: "movie" | "tv"
): Promise<void> {
  const userId = getUserId()
  await supabase
    .from("watch_history")
    .delete()
    .eq("user_id", userId)
    .eq("tmdb_id", tmdbId)
    .eq("media_type", mediaType)
}

export async function clearWatchHistory(): Promise<void> {
  const userId = getUserId()
  await supabase.from("watch_history").delete().eq("user_id", userId)
}

export async function addToFavorites(
  tmdbId: number,
  mediaType: "movie" | "tv"
): Promise<void> {
  const userId = getUserId()
  const payload = {
    user_id: userId,
    tmdb_id: tmdbId,
    media_type: mediaType,
    created_at: new Date().toISOString(),
  }

  const { error } = await supabase.from("favorites").upsert(
    {
      ...payload,
    },
    { onConflict: "user_id,tmdb_id,media_type" }
  )

  if (error) {
    const local = readLocalFavorites(userId)
    const next = local.some((item) => item.tmdb_id === tmdbId && item.media_type === mediaType)
      ? local
      : [...local, payload as Favorite]
    writeLocalFavorites(userId, next)
  }
}

export async function removeFromFavorites(
  tmdbId: number,
  mediaType: "movie" | "tv"
): Promise<void> {
  const userId = getUserId()
  const { error } = await supabase
    .from("favorites")
    .delete()
    .eq("user_id", userId)
    .eq("tmdb_id", tmdbId)
    .eq("media_type", mediaType)

  if (error) {
    const local = readLocalFavorites(userId)
    writeLocalFavorites(userId, local.filter((item) => !(item.tmdb_id === tmdbId && item.media_type === mediaType)))
  }
}

export async function getFavorites(limit: number = 50): Promise<Favorite[]> {
  const userId = getUserId()
  const { data, error } = await supabase
    .from("favorites")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit)

  if (error) {
    console.warn("Failed to get favorites, using local fallback:", error)
    return readLocalFavorites(userId)
  }

  const favorites = data || []
  writeLocalFavorites(userId, favorites)
  return favorites
}

export async function isFavorite(tmdbId: number, mediaType: "movie" | "tv"): Promise<boolean> {
  const userId = getUserId()
  const { data, error } = await supabase
    .from("favorites")
    .select("id")
    .eq("user_id", userId)
    .eq("tmdb_id", tmdbId)
    .eq("media_type", mediaType)
    .limit(1)

  if (error) {
    return readLocalFavorites(userId).some((item) => item.tmdb_id === tmdbId && item.media_type === mediaType)
  }
  return (data?.length || 0) > 0
}

export async function toggleFavorite(
  tmdbId: number,
  mediaType: "movie" | "tv"
): Promise<boolean> {
  const fav = await isFavorite(tmdbId, mediaType)
  if (fav) {
    await removeFromFavorites(tmdbId, mediaType)
    return false
  } else {
    await addToFavorites(tmdbId, mediaType)
    return true
  }
}

export async function createWatchParty(
  tmdbId: number,
  mediaType: "movie" | "tv",
  season?: number,
  episode?: number
): Promise<string> {
  const userId = getUserId()
  const roomId = `wp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`

  await supabase.from("watch_party_rooms").insert({
    room_id: roomId,
    host_id: userId,
    tmdb_id: tmdbId,
    media_type: mediaType,
    season,
    episode,
    current_time: 0,
    is_playing: false,
    created_at: new Date().toISOString(),
  })

  await supabase.from("watch_party_participants").insert({
    room_id: roomId,
    user_id: userId,
    joined_at: new Date().toISOString(),
  })

  return roomId
}

export async function joinWatchParty(roomId: string): Promise<boolean> {
  const userId = getUserId()

  const { data: existing } = await supabase
    .from("watch_party_participants")
    .select("id")
    .eq("room_id", roomId)
    .eq("user_id", userId)
    .limit(1)

  if (existing && existing.length > 0) return true

  const { error } = await supabase.from("watch_party_participants").insert({
    room_id: roomId,
    user_id: userId,
    joined_at: new Date().toISOString(),
  })

  return !error
}

export async function leaveWatchParty(roomId: string): Promise<void> {
  const userId = getUserId()
  await supabase
    .from("watch_party_participants")
    .delete()
    .eq("room_id", roomId)
    .eq("user_id", userId)
}

export async function updateWatchPartyState(
  roomId: string,
  currentTime: number,
  isPlaying: boolean
): Promise<void> {
  const userId = getUserId()

  const { data: room } = await supabase
    .from("watch_party_rooms")
    .select("host_id")
    .eq("room_id", roomId)
    .limit(1)

  if (!room || room[0]?.host_id !== userId) return

  await supabase
    .from("watch_party_rooms")
    .update({
      current_time: currentTime,
      is_playing: isPlaying,
    })
    .eq("room_id", roomId)
}

export async function getWatchPartyRoom(roomId: string): Promise<WatchPartyRoom | null> {
  const { data, error } = await supabase
    .from("watch_party_rooms")
    .select("*")
    .eq("room_id", roomId)
    .limit(1)

  if (error || !data || data.length === 0) return null
  return data[0]
}

export async function getWatchPartyParticipants(roomId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("watch_party_participants")
    .select("user_id")
    .eq("room_id", roomId)

  if (error) return []
  return (data || []).map((p) => p.user_id)
}
