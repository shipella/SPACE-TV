import { Capacitor, CapacitorHttp } from "@capacitor/core"
import { getTVDetails, getTVExternalIds } from "@/lib/tmdb"
import { findUIndexEpisodeMagnet } from "@/lib/uindex"

const WEBTOR_HOST = "webtor.p.rapidapi.com"
const WEBTOR_BASE = `https://${WEBTOR_HOST}`

interface WebtorResourceResponse {
  id: string
  name: string
  magnet_uri: string
}

interface WebtorListItem {
  id: string
  name: string
  path: string
  type: string
  size: number
  media_format?: string
  mime_type?: string
  ext?: string
}

interface WebtorListResponse {
  items: WebtorListItem[]
}

interface WebtorTrack {
  kind?: string
  src?: string
  srclang?: string
  label?: string
}

interface WebtorExportResponse {
  exports?: {
    stream?: {
      url?: string
      html_tag?: {
        poster?: string
        tracks?: WebtorTrack[]
      }
    }
  }
}

function getHeaders() {
  const apiKey = process.env.NEXT_PUBLIC_RAPIDAPI_KEY

  if (!apiKey) {
    throw new Error("RapidAPI key is missing")
  }

  return {
    "X-RapidAPI-Key": apiKey,
    "X-RapidAPI-Host": WEBTOR_HOST,
  }
}

async function requestJson<T>(url: string, init?: { method?: "GET" | "POST"; body?: string; headers?: Record<string, string> }) {
  const headers = { ...getHeaders(), ...(init?.headers || {}) }

  if (Capacitor.isNativePlatform()) {
    const response = await CapacitorHttp.request({
      url,
      method: init?.method || "GET",
      headers,
      data: init?.body,
      responseType: "json",
    })

    return response.data as T
  }

  const response = await fetch(url, {
    method: init?.method || "GET",
    headers,
    body: init?.body,
  })

  if (!response.ok) {
    throw new Error(`Webtor request failed: ${response.status}`)
  }

  return response.json() as Promise<T>
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function createPlayerHtml({ streamUrl, poster, tracks, title }: { streamUrl: string; poster?: string; tracks?: WebtorTrack[]; title: string }) {
  const escapedTitle = escapeHtml(title)
  const escapedPoster = poster ? escapeHtml(poster) : ""
  const trackTags = (tracks || [])
    .filter((track) => track.src)
    .map((track) => `<track kind="${track.kind || "subtitles"}" src="${escapeHtml(track.src || "")}" srclang="${escapeHtml(track.srclang || "en")}" label="${escapeHtml(track.label || "Subtitle")}" />`)
    .join("")

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      html, body { margin: 0; width: 100%; height: 100%; background: #000; overflow: hidden; }
      video { width: 100%; height: 100%; object-fit: contain; background: #000; }
    </style>
    <script src="https://cdn.jsdelivr.net/npm/hls.js@latest"></script>
  </head>
  <body>
    <video id="player" controls playsinline autoplay poster="${escapedPoster}" title="${escapedTitle}">${trackTags}</video>
    <script>
      const streamUrl = ${JSON.stringify(streamUrl)};
      const video = document.getElementById('player');
      window.open = () => null;
      document.addEventListener('click', function(event) {
        const link = event.target && event.target.closest ? event.target.closest('a') : null;
        if (link) {
          event.preventDefault();
          event.stopPropagation();
        }
      }, true);
      if (window.Hls && window.Hls.isSupported() && streamUrl.includes('.m3u8')) {
        const hls = new window.Hls();
        hls.loadSource(streamUrl);
        hls.attachMedia(video);
        hls.on(window.Hls.Events.MANIFEST_PARSED, () => video.play().catch(() => {}));
      } else {
        video.src = streamUrl;
        video.play().catch(() => {});
      }
    </script>
  </body>
</html>`
}

function pickEpisodeFile(items: WebtorListItem[], season: number, episode: number) {
  const token = `s${String(season).padStart(2, "0")}e${String(episode).padStart(2, "0")}`
  const videoItems = items.filter((item) => item.media_format === "video" || item.mime_type?.startsWith("video/") || ["mkv", "mp4", "avi", "m4v"].includes((item.ext || "").toLowerCase()))

  const scored = videoItems.map((item) => {
    const normalized = item.name.toLowerCase()
    let score = 0
    if (normalized.includes(token)) score += 140
    if (normalized.includes("1080p")) score += 10
    if (normalized.includes("720p")) score += 6
    if (normalized.includes("web")) score += 6
    return { item, score }
  }).sort((a, b) => b.score - a.score)

  return scored[0]?.item || videoItems[0] || items[0]
}

export async function fetchWebtorTvPlayerHtml(tmdbId: number, season: number, episode: number) {
  const [detail, externalIds] = await Promise.all([
    getTVDetails(tmdbId),
    getTVExternalIds(tmdbId).catch(() => ({ imdb_id: undefined as string | undefined })),
  ])

  const title = detail.name || detail.title || "TV Episode"
  const year = (detail.first_air_date || "").slice(0, 4)
  const candidate = await findUIndexEpisodeMagnet({ title, year, season, episode })

  const resource = await requestJson<WebtorResourceResponse>(`${WEBTOR_BASE}/resource/`, {
    method: "POST",
    body: candidate.magnet,
    headers: {
      "Content-Type": "text/plain",
    },
  })

  const list = await requestJson<WebtorListResponse>(`${WEBTOR_BASE}/resource/${resource.id}/list?path=%2F&output=list&sort=name&limit=1000`)
  const content = pickEpisodeFile(list.items || [], season, episode)

  if (!content?.id) {
    throw new Error("No playable episode file found in torrent")
  }

  const imdbQuery = externalIds.imdb_id ? `&imdb-id=${encodeURIComponent(externalIds.imdb_id)}` : ""
  const exportData = await requestJson<WebtorExportResponse>(`${WEBTOR_BASE}/resource/${resource.id}/export/${content.id}?types=stream,subtitles,media_probe${imdbQuery}`)
  const stream = exportData.exports?.stream

  if (!stream?.url) {
    throw new Error("Webtor did not return a playable stream URL")
  }

  return createPlayerHtml({
    streamUrl: stream.url,
    poster: stream.html_tag?.poster,
    tracks: stream.html_tag?.tracks,
    title: `${title} S${String(season).padStart(2, "0")}E${String(episode).padStart(2, "0")}`,
  })
}
