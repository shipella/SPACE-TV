import { Capacitor, CapacitorHttp } from "@capacitor/core"

export interface LiveScoreMatch {
  id: string
  country: string
  countrySlug: string
  competition: string
  dateLabel: string
  minute: string
  status: string
  home: string
  away: string
  homeScore: number
  awayScore: number
  matchUrl: string
  flagUrl: string
}

export interface LiveScoreLineupPlayer {
  id: string
  name: string
  shortName: string
  number: number
  x: number
  y: number
  portraitUrl: string | null
  shirtUrl: string | null
  teamBadgeUrl: string | null
}

export interface LiveScoreLineup {
  homeFormation: string
  awayFormation: string
  homePlayers: LiveScoreLineupPlayer[]
  awayPlayers: LiveScoreLineupPlayer[]
  homeBadgeUrl: string | null
  awayBadgeUrl: string | null
}

interface LiveScoreActorResponse {
  player?: {
    imageUrl?: string
  }
}

function decodeHtml(value: string) {
  if (typeof window === "undefined") return value.replace(/&#x27;/g, "'").replace(/&amp;/g, "&")
  const textarea = document.createElement("textarea")
  textarea.innerHTML = value
  return textarea.value
}

async function getHtml(url: string) {
  if (Capacitor.isNativePlatform()) {
    const response = await CapacitorHttp.get({ url, headers: { Accept: "text/html" } })
    return typeof response.data === "string" ? response.data : JSON.stringify(response.data)
  }

  const response = await fetch(url)
  return response.text()
}

async function getJson<T>(url: string) {
  if (Capacitor.isNativePlatform()) {
    const response = await CapacitorHttp.get({ url, headers: { Accept: "application/json" } })
    return response.data as T
  }

  const response = await fetch(url)
  return response.json() as Promise<T>
}

function normalizeMatchUrl(url: string) {
  const withoutDomain = url
    .replace(/^https?:\/\/www\.livescores\.com/i, "")
    .replace(/^https?:\/\/www\.livescore\.com\/en/i, "")
    .replace(/^https?:\/\/www\.livescore\.com/i, "")

  const sanitized = withoutDomain.startsWith("/") ? withoutDomain : `/${withoutDomain}`
  return `https://www.livescore.com/en${sanitized.replace(/\/+$/, "/")}`
}

function toLineupsUrl(url: string) {
  const normalized = normalizeMatchUrl(url)
  return normalized.endsWith("/lineups/") ? normalized : `${normalized.replace(/\/+$/, "")}/lineups/`
}

function getPortraitUrl(imageUrl?: string | null) {
  return imageUrl ? `https://storage.livescore.com/images/headshots/medium/${imageUrl}` : null
}

function getShirtUrl(shirtSlug?: string | null) {
  return shirtSlug ? `https://storage.livescore.com/images/tshirt/high/${shirtSlug}` : null
}

function getTeamBadgeUrl(badgeSlug?: string | null) {
  return badgeSlug ? `https://storage.livescore.com/images/team/medium/${badgeSlug}` : null
}

function parseNextData(html: string) {
  const match = html.match(/<script id="__NEXT_DATA__" type="application\/json">(.*?)<\/script>/)
  if (!match) throw new Error("Unable to read LiveScore page data")
  return JSON.parse(match[1])
}

function mapPlayersToField(
  players: Array<{ id?: string; playerId?: string; name: string; shortName?: string; number?: number; fieldPosition?: string }>,
  side: "home" | "away",
  actorMap: Map<string, LiveScoreActorResponse>,
  shirtUrl: string | null,
  badgeUrl: string | null,
) {
  const enriched = players
    .map((player) => {
      const [rowRaw, colRaw] = (player.fieldPosition || "0:0").split(":")
      return {
        id: player.playerId || player.id || player.name,
        name: player.name,
        shortName: player.shortName || player.name,
        number: player.number || 0,
        row: Number.parseInt(rowRaw || "0", 10),
        col: Number.parseInt(colRaw || "0", 10),
      }
    })
    .filter((player) => player.row > 0)

  const rowGroups = new Map<number, typeof enriched>()
  enriched.forEach((player) => {
    const group = rowGroups.get(player.row) || []
    group.push(player)
    rowGroups.set(player.row, group)
  })

  const totalRows = Math.max(...Array.from(rowGroups.keys()), 1)

  return enriched.map((player) => {
    const row = rowGroups.get(player.row) || [player]
    const ordered = [...row].sort((a, b) => a.col - b.col)
    const positionIndex = ordered.findIndex((candidate) => candidate.id === player.id)
    const spread = ordered.length === 1 ? 0 : positionIndex / (ordered.length - 1)
    const x = ordered.length === 1 ? 50 : 16 + spread * 68
    const rowSpread = totalRows === 1 ? 0 : (player.row - 1) / (totalRows - 1)
    const yBase = 16 + rowSpread * 70
    const actor = actorMap.get(player.id)

    return {
      id: player.id,
      name: player.name,
      shortName: player.shortName,
      number: player.number,
      x,
      y: side === "home" ? 100 - yBase : yBase,
      portraitUrl: getPortraitUrl(actor?.player?.imageUrl),
      shirtUrl,
      teamBadgeUrl: badgeUrl,
    }
  })
}

async function getActorProfiles(playerIds: string[]) {
  const uniqueIds = Array.from(new Set(playerIds.filter(Boolean)))
  const entries = await Promise.all(
    uniqueIds.map(async (playerId) => {
      try {
        const actor = await getJson<LiveScoreActorResponse>(`https://prod-cdn-actor-api.livescore.com/api/v1/player/${playerId}?locale=en`)
        return [playerId, actor] as const
      } catch {
        return [playerId, {}] as const
      }
    }),
  )

  return new Map(entries)
}

export async function getLiveScoreLineup(matchUrl: string): Promise<LiveScoreLineup | null> {
  const html = await getHtml(toLineupsUrl(matchUrl))
  const nextData = parseNextData(html)
  const event = nextData?.props?.pageProps?.initialEventData?.event

  if (!event?.lineups || !event?.fieldData?.canRenderField) {
    return null
  }

  const playerIds = [
    ...(event.lineups.homeStarters || []).map((player: { playerId?: string }) => player.playerId || ""),
    ...(event.lineups.awayStarters || []).map((player: { playerId?: string }) => player.playerId || ""),
  ]

  const actors = await getActorProfiles(playerIds)
  const homeBadgeUrl = getTeamBadgeUrl(event.homeTeamBadge || event.homeTeamImgSlug)
  const awayBadgeUrl = getTeamBadgeUrl(event.awayTeamBadge || event.awayTeamImgSlug)
  const homeShirtUrl = getShirtUrl(event.homeTeamTshirtSlug)
  const awayShirtUrl = getShirtUrl(event.awayTeamTshirtSlug)

  return {
    homeFormation: event.fieldData.homeFormation || "",
    awayFormation: event.fieldData.awayFormation || "",
    homePlayers: mapPlayersToField(event.lineups.homeStarters || [], "home", actors, homeShirtUrl, homeBadgeUrl),
    awayPlayers: mapPlayersToField(event.lineups.awayStarters || [], "away", actors, awayShirtUrl, awayBadgeUrl),
    homeBadgeUrl,
    awayBadgeUrl,
  }
}

export async function getLiveScoreMatches(limit: number = 8): Promise<LiveScoreMatch[]> {
  const html = await getHtml("https://www.livescores.com/football/live/")
  const sections = html.split('<div class="lb">').slice(1)
  const matches: LiveScoreMatch[] = []

  for (const section of sections) {
    const countryMatch = section.match(/href="\/football\/([^\/"]+)\/" class="Xb"><span class="ob">([^<]+)<\/span><\/a>/)
    const competitionMatch = section.match(/<span class="pb">([^<]+)<\/span><\/a>/)
    const dateMatch = section.match(/<span class="mb">([^<]+)<\/span>/)

    if (!countryMatch || !competitionMatch) continue

    const countrySlug = countryMatch[1]
    const country = decodeHtml(countryMatch[2])
    const competition = decodeHtml(competitionMatch[1])
    const dateLabel = decodeHtml(dateMatch?.[1] || "")
    const flagUrl = `https://storage.livescore.com/images/flag/${countrySlug}.jpg`

    const matchRegex = /href="(\/football\/[^\"]+\/([0-9]+)\/)" target="_self" class="Xb"><div class="Pg"><span class="Dh Hh"><span class="Ih Eh Hh">([^<]+)<\/span><\/span><span class="Tg"><span class="Ug"><span class="Wg">([^<]+)<\/span><\/span><span class="Rg"><span class="Zg">([^<]*)<\/span><span class="bh">[\s\S]*?<\/span><span class="ah">([^<]*)<\/span><\/span><span class="Vg"><span class="Wg">([^<]+)<\/span>/g
    let match: RegExpExecArray | null = null

    while ((match = matchRegex.exec(section)) !== null && matches.length < limit) {
      const minute = decodeHtml(match[3]).trim()
      const home = decodeHtml(match[4]).trim()
      const homeScore = Number.parseInt(match[5] || "0", 10)
      const awayScore = Number.parseInt(match[6] || "0", 10)
      const away = decodeHtml(match[7]).trim()
      const status = minute.includes("'") ? "Live" : minute.startsWith("FT") ? "Finished" : "Upcoming"

      matches.push({
        id: match[2],
        country,
        countrySlug,
        competition,
        dateLabel,
        minute,
        status,
        home,
        away,
        homeScore: Number.isNaN(homeScore) ? 0 : homeScore,
        awayScore: Number.isNaN(awayScore) ? 0 : awayScore,
        matchUrl: normalizeMatchUrl(`https://www.livescores.com${match[1]}`),
        flagUrl,
      })
    }

    if (matches.length >= limit) break
  }

  return matches
}
