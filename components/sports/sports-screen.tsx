"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { motion } from "framer-motion"
import { ChevronDown, Loader2, Radio, Trophy } from "lucide-react"
import { GlassCard, GlassSectionHeader } from "@/components/ui/liquid-glass"
import {
  getLiveScoreLineup,
  getLiveScoreMatches,
  type LiveScoreLineup,
  type LiveScoreLineupPlayer,
  type LiveScoreMatch,
} from "@/lib/livescore"
import { usePlayerStore } from "@/store/use-player-store"
import type { Channel } from "@/lib/m3u-parser"

const SPORTS_KEYWORDS = ["sport", "football", "soccer", "nba", "nfl", "boxing", "ufc", "espn", "bein", "sky sports", "tennis", "cricket"]
const SPORTS_BANNER = "https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=1600&q=80"

const COUNTRY_TO_FLAG_CODE: Record<string, string> = {
  england: "gb-eng",
  usa: "us",
  tanzania: "tz",
  spain: "es",
  germany: "de",
  italy: "it",
  france: "fr",
  portugal: "pt",
  argentina: "ar",
  brazil: "br",
}

function getFallbackFlagUrl(countrySlug: string, country: string) {
  const code = COUNTRY_TO_FLAG_CODE[countrySlug.toLowerCase()] || COUNTRY_TO_FLAG_CODE[country.toLowerCase()] || "un"
  return code === "un" ? `https://ui-avatars.com/api/?name=${encodeURIComponent(country)}&background=111827&color=ffffff&size=64` : `https://flagcdn.com/w80/${code}.png`
}

function getFallbackFaceUrl(name: string) {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0f172a&color=ffffff&size=128`
}

function getFallbackTeamBadgeUrl(name: string) {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=111827&color=ffffff&size=128&rounded=true`
}

const FALLBACK_MATCHES: LiveScoreMatch[] = [
  {
    id: "fallback-1",
    country: "England",
    countrySlug: "england",
    competition: "Premier League",
    dateLabel: "Today",
    minute: "67'",
    status: "Live",
    home: "Arsenal",
    away: "Liverpool",
    homeScore: 2,
    awayScore: 1,
    matchUrl: "https://www.livescore.com/en/football/england/premier-league/newcastle-united-vs-manchester-united/1529107/",
    flagUrl: "https://storage.livescore.com/images/flag/england.jpg",
  },
  {
    id: "fallback-2",
    country: "USA",
    countrySlug: "usa",
    competition: "NBA",
    dateLabel: "Today",
    minute: "Q3 04:18",
    status: "Live",
    home: "Lakers",
    away: "Celtics",
    homeScore: 88,
    awayScore: 91,
    matchUrl: "https://www.livescore.com/en/basketball/",
    flagUrl: "https://storage.livescore.com/images/flag/usa.jpg",
  },
]

function isSportsChannel(channel: Channel) {
  const value = `${channel.name} ${channel.group} ${channel.tvgName || ""}`.toLowerCase()
  return SPORTS_KEYWORDS.some((keyword) => value.includes(keyword))
}

function fallbackPlayers(teamName: string, side: "home" | "away"): LiveScoreLineupPlayer[] {
  const names = teamName === "Arsenal"
    ? ["Raya", "White", "Saliba", "Gabriel", "Timber", "Rice", "Odegaard", "Merino", "Saka", "Martinelli", "Havertz"]
    : ["Alisson", "Alexander-Arnold", "Konate", "Van Dijk", "Robertson", "Mac Allister", "Szoboszlai", "Gravenberch", "Salah", "Diaz", "Nunez"]

  return names.map((name, index) => {
    const row = index === 0 ? 0 : index <= 4 ? 1 : index <= 7 ? 2 : 3
    const rowOffsets = [1, 4, 3, 3]
    const rowCountsBefore = row === 0 ? 0 : row === 1 ? 1 : row === 2 ? 5 : 8
    const col = index - rowCountsBefore
    const x = rowOffsets[row] === 1 ? 50 : 16 + (col / Math.max(rowOffsets[row] - 1, 1)) * 68
    const yBase = 16 + row * 22

    return {
      id: `${teamName}-${index}`,
      name,
      shortName: name,
      number: index + 1,
      x,
      y: side === "home" ? 100 - yBase : yBase,
      portraitUrl: null,
      shirtUrl: null,
      teamBadgeUrl: getFallbackTeamBadgeUrl(teamName),
    }
  })
}

function TeamBadge({ name }: { name: string }) {
  const initials = name.split(" ").slice(0, 2).map((part) => part[0]).join("").slice(0, 2).toUpperCase()
  return <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-xs font-semibold uppercase tracking-[0.22em] text-white">{initials}</div>
}

function PlayerChip({ player }: { player: LiveScoreLineupPlayer }) {
  const [imageFailed, setImageFailed] = useState(false)
  const initials = player.shortName.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()
  const avatarSrc = !imageFailed ? player.portraitUrl || player.shirtUrl || player.teamBadgeUrl || getFallbackFaceUrl(player.name) : player.shirtUrl || player.teamBadgeUrl || getFallbackFaceUrl(player.name)

  return (
    <div className="absolute -translate-x-1/2 -translate-y-1/2 text-center" style={{ left: `${player.x}%`, top: `${player.y}%` }}>
      <div className="mx-auto flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-white/18 bg-black/24 shadow-[0_0_18px_rgba(0,0,0,0.24)] sm:h-12 sm:w-12">
        {avatarSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarSrc} alt={player.name} className="h-full w-full object-cover" onError={() => setImageFailed(true)} crossOrigin="anonymous" />
        ) : (
          <span className="text-[11px] font-semibold text-white">{initials}</span>
        )}
      </div>
      <div className="mt-1 max-w-[54px] text-[9px] font-semibold leading-3 text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] sm:max-w-[62px] sm:text-[10px]">{player.shortName}</div>
      <div className="text-[9px] text-white/64">#{player.number}</div>
    </div>
  )
}

function Pitch({ teamName, side, formation, players }: { teamName: string; side: "home" | "away"; formation: string; players: LiveScoreLineupPlayer[] }) {
  return (
    <div className="relative overflow-hidden rounded-[22px] border border-white/8 bg-[linear-gradient(180deg,#0f5132,#0b3b26)] p-3">
      <div className="absolute inset-x-1/2 top-0 bottom-0 w-px -translate-x-1/2 bg-white/12" />
      <div className="absolute left-3 right-3 top-3 bottom-3 rounded-[18px] border border-white/12" />
      <div className="absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/12" />
      <div className="absolute left-3 right-3 top-[22%] h-px bg-white/10" />
      <div className="absolute left-3 right-3 bottom-[22%] h-px bg-white/10" />
      <div className="mb-3 flex items-center justify-between">
        <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/64">{teamName}</div>
        <div className="rounded-full bg-black/20 px-2.5 py-1 text-[10px] uppercase tracking-[0.22em] text-white/72">{formation || "XI"}</div>
      </div>

      <div className="relative h-[220px] sm:h-[260px]">
        {players.map((player) => (
          <PlayerChip key={`${side}-${player.id}`} player={player} />
        ))}
      </div>
    </div>
  )
}

interface SportsScreenProps {
  onPlayChannel: (channel: Channel) => void
}

export function SportsScreen({ onPlayChannel }: SportsScreenProps) {
  const { playlist } = usePlayerStore()
  const [matches, setMatches] = useState<LiveScoreMatch[]>(FALLBACK_MATCHES)
  const [lineups, setLineups] = useState<Record<string, LiveScoreLineup | null>>({})
  const [loadingScores, setLoadingScores] = useState(true)
  const [loadingLineupId, setLoadingLineupId] = useState<string | null>(null)
  const [expandedMatch, setExpandedMatch] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("-")

  const channels = useMemo(() => (playlist?.channels || []).filter(isSportsChannel), [playlist])

  useEffect(() => {
    let active = true

    const loadScores = async () => {
      try {
        const data = await getLiveScoreMatches(8)
        if (!active || data.length === 0) return
        setMatches(data)
        setExpandedMatch((current) => current || data[0]?.id || null)
        setLastUpdated(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }))
      } catch {
        if (!active) return
        setMatches(FALLBACK_MATCHES)
        setExpandedMatch((current) => current || FALLBACK_MATCHES[0]?.id || null)
      } finally {
        if (active) setLoadingScores(false)
      }
    }

    void loadScores()
    const timer = window.setInterval(() => {
      void loadScores()
    }, 300000)

    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [])

  const loadLineup = useCallback(async (match: LiveScoreMatch) => {
    if (lineups[match.id] !== undefined) return

    setLoadingLineupId(match.id)
    try {
      const lineup = await getLiveScoreLineup(match.matchUrl)
      setLineups((current) => ({ ...current, [match.id]: lineup }))
    } catch {
      setLineups((current) => ({ ...current, [match.id]: null }))
    } finally {
      setLoadingLineupId((current) => current === match.id ? null : current)
    }
  }, [lineups])

  useEffect(() => {
    const current = matches.find((match) => match.id === expandedMatch)
    if (current) void loadLineup(current)
  }, [expandedMatch, loadLineup, matches])

  return (
    <div className="relative flex flex-1 flex-col overflow-y-auto pb-32 pt-5 safe-area-top">
      <div className="screen-sheen" />

      <div className="px-5">
          <div className="relative overflow-hidden rounded-[28px] bg-[#0a111d]">
            <div className="relative aspect-[2.6] lg:aspect-[3.1]">
            <Image src={SPORTS_BANNER} alt="Sports banner" fill className="object-cover" unoptimized />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,10,18,0.12),rgba(4,10,18,0.18)_35%,rgba(4,10,18,0.92)_100%)]" />
            <div className="absolute inset-x-0 bottom-0 p-4">
              <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-black/24 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-white/78">
                <Radio className="h-3 w-3" />
                Sports
              </div>
              <h1 className="text-[28px] font-semibold tracking-[-0.05em] text-white">Sports</h1>
              <p className="mt-1 max-w-[15rem] text-xs leading-5 text-white/62">Live scores, line-ups, and sports IPTV channels in one view.</p>
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-[24px] bg-black/26 p-4 backdrop-blur-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.28em] text-emerald-200">
                <Radio className="h-3.5 w-3.5" />
                Match Centre
              </div>
              <p className="max-w-[16rem] text-xs leading-5 text-white/56">LiveScore-inspired cards with visible flags, live tags, and player line-up fields.</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-[18px] bg-white/8 text-emerald-200 shadow-[0_0_35px_rgba(52,211,153,0.25)]">
              <Trophy className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between rounded-[20px] border border-white/8 bg-white/[0.04] px-3.5 py-2.5 text-[10px] uppercase tracking-[0.18em] text-white/46">
            <span>Source: LiveScore refresh</span>
            <span>{loadingScores ? "Updating..." : `Updated ${lastUpdated}`}</span>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-4 px-5">
        {matches.map((match) => {
          const open = expandedMatch === match.id
          const lineup = lineups[match.id]
          const homePlayers = lineup?.homePlayers || fallbackPlayers(match.home, "home")
          const awayPlayers = lineup?.awayPlayers || fallbackPlayers(match.away, "away")

          return (
            <motion.div key={match.id} whileHover={{ y: -2 }} className="overflow-hidden rounded-[24px] bg-black/26 shadow-[0_16px_34px_rgba(0,0,0,0.16)]">
              <button
                onClick={() => {
                  const nextOpen = open ? null : match.id
                  setExpandedMatch(nextOpen)
                  if (!open) void loadLineup(match)
                }}
                className="w-full px-4 py-4 text-left"
              >
                <div className="mb-3 flex items-center justify-between gap-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/48">
                  <div className="flex min-w-0 items-center gap-2">
                     <img src={match.flagUrl || getFallbackFlagUrl(match.countrySlug, match.country)} alt={match.country} className="h-5 w-5 shrink-0 rounded-full object-cover" crossOrigin="anonymous" onError={(event) => { event.currentTarget.src = getFallbackFlagUrl(match.countrySlug, match.country) }} />
                    <span className="truncate">{match.country}</span>
                    <span className="text-white/28">/</span>
                    <span className="truncate">{match.competition}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {match.status === "Live" && <span className="rounded-full bg-red-500/18 px-2.5 py-1 text-red-200">LIVE</span>}
                    <span className="rounded-full bg-white/6 px-2.5 py-1 text-white/70">{match.minute}</span>
                  </div>
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5">
                  <div className="flex min-w-0 items-center gap-2 text-[13px] font-semibold text-white">
                    <TeamBadge name={match.home} />
                    <span className="line-clamp-2 leading-tight">{match.home}</span>
                  </div>
                  <div className="rounded-[16px] bg-white px-3 py-2 text-[15px] font-bold text-slate-950">
                    {match.homeScore} - {match.awayScore}
                  </div>
                  <div className="flex min-w-0 items-center justify-end gap-2 text-right text-[13px] font-semibold text-white">
                    <span className="line-clamp-2 leading-tight">{match.away}</span>
                    <TeamBadge name={match.away} />
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-end gap-2 text-[11px] text-white/55">
                  Line-up field
                  <ChevronDown className={open ? "h-4 w-4 rotate-180 transition-transform" : "h-4 w-4 transition-transform"} />
                </div>
              </button>

              {open && (
                <div className="border-t border-white/8 px-4 py-4 animate-float-in">
                  {loadingLineupId === match.id ? (
                    <div className="glass flex items-center justify-center gap-3 rounded-[24px] px-4 py-5 text-sm text-white/62">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading player faces and lineups
                    </div>
                  ) : (
                    <div className="grid gap-3 lg:grid-cols-2">
                      <Pitch teamName={match.home} side="home" formation={lineup?.homeFormation || "4-3-3"} players={homePlayers} />
                      <Pitch teamName={match.away} side="away" formation={lineup?.awayFormation || "4-3-3"} players={awayPlayers} />
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )
        })}

        {loadingScores && (
          <div className="flex items-center justify-center gap-3 rounded-[24px] bg-black/26 px-4 py-4 text-sm text-white/58">
            <Loader2 className="h-4 w-4 animate-spin" />
            Refreshing scores from LiveScore
          </div>
        )}
      </div>

      <div className="mt-7 px-5">
        <GlassSectionHeader title="Sports Channels" subtitle="Filtered IPTV" action={<span className="text-sm text-white/42">{channels.length} loaded</span>} />

        {channels.length === 0 ? (
          <div className="rounded-[28px] bg-black/26 px-5 py-6 text-sm text-white/54">No sports channels were detected in the active M3U playlist yet.</div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {channels.map((channel) => (
              <button
                key={channel.id}
                onClick={() => onPlayChannel(channel)}
                className="flex items-center gap-3 rounded-[22px] bg-black/26 px-3 py-3 text-left transition-transform duration-200 active:scale-[0.98]"
              >
                <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-[16px] bg-white/6">
                  {channel.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={channel.logo} alt={channel.name} className="h-9 w-9 object-contain" crossOrigin="anonymous" />
                  ) : (
                    <Trophy className="h-5 w-5 text-white/35" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-white">{channel.name}</div>
                  <div className="flex items-center gap-2 pt-1 text-[11px] uppercase tracking-[0.2em] text-white/40">
                    <span className={channel.streamStatus === "offline" ? "h-1.5 w-1.5 rounded-full bg-zinc-500" : channel.streamStatus === "live" ? "h-1.5 w-1.5 rounded-full bg-emerald-400" : "h-1.5 w-1.5 rounded-full bg-amber-300"} />
                    <span className="truncate">{channel.group || "Sports"}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
