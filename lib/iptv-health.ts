import type { Channel, ParsedPlaylist } from "@/lib/m3u-parser"

export async function probeChannelStatus(url: string, timeoutMs: number = 4500): Promise<Channel["streamStatus"]> {
  if (/\[[^\]]+\]/.test(url)) {
    return "checking"
  }
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs)

  try {
    await fetch(url, {
      method: "GET",
      mode: "no-cors",
      cache: "no-store",
      signal: controller.signal,
    })

    return "live"
  } catch {
    return "offline"
  } finally {
    window.clearTimeout(timeout)
  }
}

export async function tagPlaylistHealth(
  playlist: ParsedPlaylist,
  onUpdate: (channelId: string, status: Channel["streamStatus"]) => void,
  limit: number = 48,
) {
  const channels = playlist.channels.slice(0, limit)

  await Promise.all(
    channels.map(async (channel) => {
      const status = await probeChannelStatus(channel.url)
      onUpdate(channel.id, status)
    }),
  )
}
