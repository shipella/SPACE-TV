export interface Channel {
  id: string
  name: string
  logo: string
  group: string
  url: string
  tvgId?: string
  tvgName?: string
  isLive?: boolean
}

export interface ParsedPlaylist {
  channels: Channel[]
  groups: string[]
}

export function parseM3U(content: string): ParsedPlaylist {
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
        groupSet.add(group)
        channels.push({
          id: `ch-${channels.length}-${Date.now()}`,
          name,
          logo,
          group,
          url,
          tvgId: tvgIdMatch?.[1] || undefined,
          tvgName: tvgNameMatch?.[1] || undefined,
          isLive: true,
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
