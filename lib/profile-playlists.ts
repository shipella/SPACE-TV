import { Capacitor, CapacitorHttp } from "@capacitor/core"
import { mergeParsedPlaylists, parseM3U, type ParsedPlaylist } from "@/lib/m3u-parser"
import { getProfilePlaylists, type Profile } from "@/store/use-profile-store"

export function getPrimaryEpgUrl(profile?: Profile | null) {
  if (profile?.epgUrl?.trim()) return profile.epgUrl.trim()
  if (profile?.type === "xtream" && profile.server && profile.username && profile.password) {
    const baseUrl = profile.server.replace(/\/$/, "")
    return `${baseUrl}/xmltv.php?username=${encodeURIComponent(profile.username)}&password=${encodeURIComponent(profile.password)}`
  }
  return profile?.epgUrl?.trim() || ""
}

export async function fetchPlaylistText(url: string) {
  const headers = {
    Accept: "application/x-mpegURL,text/plain,*/*",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
    Referer: url,
  }

  if (Capacitor.isNativePlatform()) {
    try {
      const response = await CapacitorHttp.get({ url, headers, responseType: "text" })
      const text = typeof response.data === "string" ? response.data : JSON.stringify(response.data)
      if (text.includes("#EXTM3U") || text.includes("#EXTINF")) {
        return text
      }
    } catch {
      // try fallback fetch strategies below
    }
  }

  try {
    const response = await fetch(url, { headers })
    if (response.ok) {
      const text = await response.text()
      if (text.includes("#EXTM3U") || text.includes("#EXTINF")) {
        return text
      }
    }
  } catch {
    // continue to proxy fallback
  }

  const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`
  try {
    const proxyResponse = await fetch(proxyUrl, { headers: { Accept: "application/x-mpegURL,text/plain,*/*" } })
    if (proxyResponse.ok) {
      return proxyResponse.text()
    }
  } catch {
    // continue to final fallback
  }

  const jinaUrl = `https://r.jina.ai/http://${url.replace(/^https?:\/\//, "")}`
  const jinaResponse = await fetch(jinaUrl, { headers: { Accept: "application/x-mpegURL,text/plain,*/*" } })
  if (!jinaResponse.ok) {
    throw new Error(`Failed to load playlist: ${jinaResponse.status}`)
  }

  return jinaResponse.text()
}

export async function validatePlaylistSource(url: string) {
  const text = await fetchPlaylistText(url)
  if (!text.includes("#EXTM3U") && !text.includes("#EXTINF")) {
    throw new Error("Invalid M3U format")
  }
  return text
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
      const text = playlist.content || await fetchPlaylistText(playlist.url)
      return parseM3U(text, {
        playlistId: playlist.id,
        playlistName: playlist.name,
      })
    }),
  )

  return mergeParsedPlaylists(parsedPlaylists)
}
