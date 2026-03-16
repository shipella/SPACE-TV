export interface Channel {
  id: string
  name: string
  logo: string
  group: string
  url: string
  tvgId?: string
  tvgName?: string
  isLive?: boolean
  playlistId?: string
  playlistName?: string
  streamStatus?: "checking" | "live" | "offline"
}

export interface ParsedPlaylist {
  channels: Channel[]
  groups: string[]
}

function normalizePlaylistUrl(url: string) {
  return url
    .replace(/\[deviceID\]/gi, "spacetv-device")
    .replace(/\[LIMITED_AD_TRACKING\]/gi, "0")
    .replace(/\[PPID\]/gi, "spacetv")
    .replace(/\[app_bundle\]/gi, "com.spacetv.app")
    .replace(/\[IFA_TYPE\]/gi, "aaid")
    .replace(/\[IFA\]/gi, "00000000-0000-0000-0000-000000000000")
    .replace(/\[IS_LAT\]/gi, "0")
    .replace(/\[LAT\]/gi, "0")
    .replace(/\[LON\]/gi, "0")
    .replace(/\[OS\]/gi, "android")
    .replace(/\[OS_VERSION\]/gi, "14")
    .replace(/\[AMZN_APP_ID\]/gi, "spacetv")
    .replace(/\[APP_VERSION\]/gi, "1.0.0")
    .replace(/\[publica_site_id\]/gi, "spacetv")
    .replace(/\[content_language\]/gi, "en")
    .replace(/\[content_rating\]/gi, "NR")
    .replace(/\[IAB_content_category\]/gi, "IAB1")
    .replace(/\[content_genre\]/gi, "Entertainment")
    .replace(/\[CONTENT_IMDB_GENRE\]/gi, "Entertainment")
    .replace(/\[device_make\]/gi, "Android")
    .replace(/\[device_model\]/gi, "SpaceTV")
    .replace(/\[PLATFORM\]/gi, "android")
    .replace(/\[app_store_url\]/gi, "https://spacetv.app")
}

export function parseM3U(content: string, options?: { playlistId?: string; playlistName?: string }): ParsedPlaylist {
  const lines = content.split("\n").map((l) => l.trim())
  const channels: Channel[] = []
  const groupSet = new Set<string>()

  let i = 0
  // Skip #EXTM3U header
  if (lines[0]?.startsWith("#EXTM3U")) i = 1

  while (i < lines.length) {
    const line = lines[i]

    if (line?.startsWith("#EXTINF:")) {
      const info = line

      // Parse attributes
      const tvgIdMatch = info.match(/tvg-id="([^"]*)"/)
      const tvgNameMatch = info.match(/tvg-name="([^"]*)"/)
      const tvgLogoMatch = info.match(/tvg-logo="([^"]*)"/)
      const groupMatch = info.match(/group-title="([^"]*)"/)

      // Channel name is after the last comma
      const nameMatch = info.match(/,(.+)$/)
      const name = nameMatch ? nameMatch[1].trim() : "Unknown Channel"

      const group = groupMatch ? groupMatch[1].trim() : "Uncategorized"
      const logo = tvgLogoMatch ? tvgLogoMatch[1].trim() : ""

      // Next non-empty, non-comment line is the URL
      let url = ""
      i++
      while (i < lines.length) {
        const nextLine = lines[i]?.trim()
        if (nextLine && !nextLine.startsWith("#")) {
          url = nextLine
          break
        }
        i++
      }

      if (url) {
        const normalizedUrl = normalizePlaylistUrl(url)
        groupSet.add(group)
        channels.push({
          id: `ch-${channels.length}-${Date.now()}`,
          name,
          logo,
          group,
          url: normalizedUrl,
          tvgId: tvgIdMatch?.[1] || undefined,
          tvgName: tvgNameMatch?.[1] || undefined,
          isLive: true,
          playlistId: options?.playlistId,
          playlistName: options?.playlistName,
          streamStatus: "checking",
        })
      }
    }

    i++
  }

  return {
    channels,
    groups: Array.from(groupSet).sort(),
  }
}

export async function fetchAndParseM3U(url: string): Promise<ParsedPlaylist> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Failed to fetch playlist: ${response.statusText}`)
  }
  const text = await response.text()
  return parseM3U(text)
}

export function mergeParsedPlaylists(playlists: ParsedPlaylist[]): ParsedPlaylist {
  const groups = new Set<string>()
  const channels = new Map<string, Channel>()

  playlists.forEach((playlist) => {
    playlist.groups.forEach((group) => groups.add(group))
    playlist.channels.forEach((channel) => {
      const key = `${channel.name.toLowerCase()}::${channel.url}`
      if (!channels.has(key)) {
        channels.set(key, channel)
      }
    })
  })

  return {
    channels: Array.from(channels.values()),
    groups: Array.from(groups).sort(),
  }
}
