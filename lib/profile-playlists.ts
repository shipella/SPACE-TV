import { mergeParsedPlaylists, parseM3U, type ParsedPlaylist } from "@/lib/m3u-parser"
import { getProfilePlaylists, type Profile } from "@/store/use-profile-store"

export function getPrimaryEpgUrl(profile?: Profile | null) {
  return profile?.epgUrl?.trim() || ""
}

export async function loadProfilePlaylists(profile?: Profile | null): Promise<ParsedPlaylist> {
  const playlistSources = getProfilePlaylists(profile)

  if (playlistSources.length === 0) {
    return {
      channels: [],
      groups: [],
    }
  }

  const parsedPlaylists = await Promise.all(
    playlistSources.map(async (playlist) => {
      const response = await fetch(playlist.url)
      if (!response.ok) {
        throw new Error(`Failed to load ${playlist.name}`)
      }

      const text = await response.text()
      return parseM3U(text, {
        playlistId: playlist.id,
        playlistName: playlist.name,
      })
    }),
  )

  return mergeParsedPlaylists(parsedPlaylists)
}
