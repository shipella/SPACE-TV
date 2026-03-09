import { Capacitor, CapacitorHttp } from "@capacitor/core"

interface UIndexCandidate {
  title: string
  magnet: string
  seeds: number
}

interface FindEpisodeMagnetOptions {
  title: string
  year?: string
  season: number
  episode: number
}

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
}

function getEpisodeTokens(season: number, episode: number) {
  const paddedSeason = String(season).padStart(2, "0")
  const paddedEpisode = String(episode).padStart(2, "0")
  return [`s${paddedSeason}e${paddedEpisode}`, `${season}x${paddedEpisode}`, `season ${season} episode ${episode}`]
}

async function fetchText(url: string) {
  if (Capacitor.isNativePlatform()) {
    const response = await CapacitorHttp.get({ url, responseType: "text" })
    return typeof response.data === "string" ? response.data : JSON.stringify(response.data)
  }

  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`UIndex request failed: ${response.status}`)
  }
  return response.text()
}

function parseSearchResults(html: string): UIndexCandidate[] {
  const doc = new DOMParser().parseFromString(html, "text/html")
  const rows = Array.from(doc.querySelectorAll("table.maintable tbody tr"))

  return rows.map((row) => {
    const magnet = row.querySelector<HTMLAnchorElement>('a[title="Download Magnet"]')?.href || ""
    const title = row.querySelector<HTMLAnchorElement>('a[href^="/details.php?id="]')?.textContent?.trim() || ""
    const seedsText = row.querySelector("td:nth-child(4)")?.textContent?.trim() || "0"
    const seeds = Number.parseInt(seedsText.replace(/[^0-9]/g, "") || "0", 10)

    return { title, magnet, seeds }
  }).filter((item) => item.title && item.magnet)
}

function scoreCandidate(candidate: UIndexCandidate, showTitle: string, year: string | undefined, episodeTokens: string[]) {
  const normalizedTitle = normalize(candidate.title)
  const normalizedShow = normalize(showTitle)
  let score = 0

  if (normalizedTitle.includes(normalizedShow)) score += 80
  if (episodeTokens.some((token) => normalizedTitle.includes(token))) score += 140
  if (year && normalizedTitle.includes(year)) score += 12
  if (normalizedTitle.includes("1080p")) score += 10
  if (normalizedTitle.includes("720p")) score += 6
  if (normalizedTitle.includes("web")) score += 6
  if (normalizedTitle.includes("complete") || normalizedTitle.includes("season pack")) score -= 30

  score += Math.min(candidate.seeds, 5000) / 120
  return score
}

export async function findUIndexEpisodeMagnet({ title, year, season, episode }: FindEpisodeMagnetOptions) {
  const episodeTokens = getEpisodeTokens(season, episode)
  const queries = [
    `${title} ${episodeTokens[0]} ${year || ""}`.trim(),
    `${title} ${episodeTokens[0]}`.trim(),
    `${title}`.trim(),
  ]

  for (const query of queries) {
    const url = `https://uindex.org/search.php?search=${encodeURIComponent(query)}&c=2&sort=seeders&order=DESC`
    const html = await fetchText(url)
    const candidates = parseSearchResults(html)
      .map((candidate) => ({
        ...candidate,
        rank: scoreCandidate(candidate, title, year, episodeTokens),
      }))
      .filter((candidate) => episodeTokens.some((token) => normalize(candidate.title).includes(token)))
      .sort((a, b) => b.rank - a.rank)

    if (candidates.length > 0) {
      return candidates[0]
    }
  }

  throw new Error(`No torrent match found on UIndex for ${title} ${episodeTokens[0]}`)
}
