import { Capacitor, CapacitorHttp } from "@capacitor/core"
import { getPrimaryEpgUrl } from "@/lib/profile-playlists"
import type { Channel } from "@/lib/m3u-parser"
import type { Profile } from "@/store/use-profile-store"

export interface EpgEntry {
  id: string
  channelName: string
  title: string
  start: string
  end: string
  startAt: number
}

async function fetchEpgXml(url: string) {
  const headers = {
    Accept: "application/xml,text/xml,text/plain,*/*",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
    Referer: url,
  }

  if (Capacitor.isNativePlatform()) {
    try {
      const response = await CapacitorHttp.get({ url, headers, responseType: "text" })
      const text = typeof response.data === "string" ? response.data : JSON.stringify(response.data)
      if (text.includes("<tv") || text.includes("<programme")) {
        return text
      }
    } catch {
      // continue to browser-style fallback
    }
  }

  try {
    const response = await fetch(url, { headers })
    if (response.ok) {
      const text = await response.text()
      if (text.includes("<tv") || text.includes("<programme")) {
        return text
      }
    }
  } catch {
    // continue to proxy fallback
  }

  const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`
  const proxyResponse = await fetch(proxyUrl, { headers: { Accept: "application/xml,text/xml,text/plain,*/*" } })
  if (proxyResponse.ok) {
    return proxyResponse.text()
  }

  const jinaUrl = `https://r.jina.ai/http://${url.replace(/^https?:\/\//, "")}`
  const jinaResponse = await fetch(jinaUrl, { headers: { Accept: "application/xml,text/xml,text/plain,*/*" } })
  if (!jinaResponse.ok) {
    throw new Error(`EPG error: ${jinaResponse.status}`)
  }
  return jinaResponse.text()
}

export function parseEpg(xml: string, channels: Channel[]): EpgEntry[] {
  const parser = new DOMParser()
  const doc = parser.parseFromString(xml, "text/xml")
  const channelMap = new Map<string, string>()

  channels.forEach((channel) => {
    ;[channel.tvgId, channel.tvgName, channel.name].filter(Boolean).forEach((value) => {
      channelMap.set(String(value).toLowerCase(), channel.name)
    })
  })

  return Array.from(doc.querySelectorAll("programme"))
    .slice(0, 800)
    .map((programme, index) => {
      const channelId = (programme.getAttribute("channel") || "").toLowerCase()
      const title = programme.querySelector("title")?.textContent?.trim() || "Untitled"
      const startRaw = programme.getAttribute("start") || ""
      const endRaw = programme.getAttribute("stop") || ""
      const startAt = parseXmltvDate(startRaw)
      const endAt = parseXmltvDate(endRaw)

      return {
        id: `${channelId}-${index}`,
        channelName: channelMap.get(channelId) || programme.getAttribute("channel") || "Unknown channel",
        title,
        start: startAt ? new Date(startAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "--:--",
        end: endAt ? new Date(endAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "--:--",
        startAt: startAt || 0,
      }
    })
    .filter((entry) => entry.channelName !== "Unknown channel")
    .sort((left, right) => left.startAt - right.startAt)
}

function parseXmltvDate(value: string) {
  if (!value) return 0
  const match = value.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/)
  if (!match) return 0

  const [, year, month, day, hour, minute, second] = match
  return Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second))
}

export async function loadEpgEntries(profile: Profile | undefined, channels: Channel[]) {
  const epgUrl = getPrimaryEpgUrl(profile)
  if (!epgUrl) return []
  const xml = await fetchEpgXml(epgUrl)
  return parseEpg(xml, channels)
}
