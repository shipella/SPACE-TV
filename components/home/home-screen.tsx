"use client"

import { useEffect, useMemo, useState, useCallback } from "react"
import { usePlayerStore } from "@/store/use-player-store"
import { useProfileStore } from "@/store/use-profile-store"
import { parseM3U, type Channel } from "@/lib/m3u-parser"
import { PosterCard } from "@/components/home/poster-card"
import {
  getTrending,
  getPopularMovies,
  getPopularTV,
  getNowPlayingMovies,
  getTopRatedTV,
  getUpcomingMovies,
  tmdbImg,
  type TMDBMovie,
} from "@/lib/tmdb"
import Image from "next/image"
import {
  Search,
  Loader2,
  Settings,
  Menu,
  Star,
  Play,
  Tv,
  Film,
  MonitorPlay,
  ChevronRight,
  Radio,
} from "lucide-react"

interface HomeScreenProps {
  onPlayChannel: (channel: Channel) => void
  onOpenCategories: () => void
  onOpenSettings: () => void
  onOpenSearch: () => void
}

function useTMDBData() {
  const [trending, setTrending] = useState<TMDBMovie[]>([])
  const [popularMovies, setPopularMovies] = useState<TMDBMovie[]>([])
  const [popularTV, setPopularTV] = useState<TMDBMovie[]>([])
  const [nowPlaying, setNowPlaying] = useState<TMDBMovie[]>([])
  const [topTV, setTopTV] = useState<TMDBMovie[]>([])
  const [upcoming, setUpcoming] = useState<TMDBMovie[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [t, pm, ptv, np, ttv, up] = await Promise.all([
          getTrending("all", "week").catch(() => []),
          getPopularMovies().catch(() => []),
          getPopularTV().catch(() => []),
          getNowPlayingMovies().catch(() => []),
          getTopRatedTV().catch(() => []),
          getUpcomingMovies().catch(() => []),
        ])
        setTrending(t)
        setPopularMovies(pm)
        setPopularTV(ptv)
        setNowPlaying(np)
        setTopTV(ttv)
        setUpcoming(up)
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [])

  return { trending, popularMovies, popularTV, nowPlaying, topTV, upcoming, isLoading }
}

function HeroBanner({ items, onPress }: { items: TMDBMovie[]; onPress: (item: TMDBMovie) => void }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const displayItems = items.slice(0, 5)
  const item = displayItems[activeIndex]

  useEffect(() => {
    if (displayItems.length <= 1) return
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % displayItems.length)
    }, 5000)
    return () => clearInterval(timer)
  }, [displayItems.length])

  if (!item) return null
  const backdrop = tmdbImg(item.backdrop_path, "w1280")
  const title = item.title || item.name || ""

  return (
    <button
      onClick={() => onPress(item)}
      className="relative w-full aspect-[16/9] overflow-hidden rounded-2xl group mx-5"
      style={{ width: "calc(100% - 40px)" }}
    >
      {backdrop && (
        <Image
          src={backdrop}
          alt={title}
          fill
          className="object-cover transition-transform duration-700 group-hover:scale-105"
          sizes="100vw"
          priority
          unoptimized
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-4">
        <h2 className="text-lg font-bold text-white leading-tight text-balance">{title}</h2>
        <p className="text-[11px] text-white/50 mt-1 line-clamp-1">{item.overview}</p>
        <div className="flex items-center gap-2 mt-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/10">
            <Play className="w-3 h-3 text-white fill-white" />
            <span className="text-[10px] font-semibold text-white">Watch</span>
          </div>
          {item.vote_average > 0 && (
            <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-amber-500/15 border border-amber-500/25">
              <Star className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
              <span className="text-[10px] font-semibold text-amber-300">{item.vote_average.toFixed(1)}</span>
            </div>
          )}
        </div>
      </div>
      {/* Dots indicator */}
      {displayItems.length > 1 && (
        <div className="absolute bottom-2 right-3 flex items-center gap-1">
          {displayItems.map((_, i) => (
            <div
              key={i}
              className={`h-1 rounded-full transition-all duration-300 ${
                i === activeIndex ? "w-4 bg-white/80" : "w-1 bg-white/30"
              }`}
            />
          ))}
        </div>
      )}
    </button>
  )
}

function LiveTVPreview({ channels, onPlay }: { channels: Channel[]; onPlay: (ch: Channel) => void }) {
  const liveChannels = channels.slice(0, 8)
  if (liveChannels.length === 0) return null

  return (
    <div>
      <SectionHeader title="Live" bold="TV" icon={<Radio className="w-3 h-3 text-red-400" />} />
      <div className="flex gap-3 overflow-x-auto scrollbar-none px-5 pb-2">
        {liveChannels.map((ch) => (
          <button
            key={ch.id}
            onClick={() => onPlay(ch)}
            className="flex flex-col items-center gap-2 shrink-0 group"
          >
            <div className="relative w-[72px] h-[72px] rounded-2xl overflow-hidden border border-white/[0.08] bg-card flex items-center justify-center group-active:scale-95 transition-transform">
              {ch.logo ? (
                <img src={ch.logo} alt={ch.name} className="w-12 h-12 object-contain" crossOrigin="anonymous" />
              ) : (
                <Tv className="w-6 h-6 text-foreground/20" />
              )}
              <div className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            </div>
            <span className="text-[9px] text-foreground/40 font-medium w-[72px] text-center truncate">
              {ch.name}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

function DashboardTiles({
  channelCount,
  movieCount,
  seriesCount,
  onTap,
}: {
  channelCount: number
  movieCount: number
  seriesCount: number
  onTap: (view: string) => void
}) {
  const tiles = [
    { label: "Live TV", count: channelCount, sub: "Channels", icon: Tv, color: "text-red-400", view: "livetv" },
    { label: "Movies", count: movieCount, sub: "Movies", icon: Film, color: "text-amber-400", view: "vod" },
    { label: "Series", count: seriesCount, sub: "Series", icon: MonitorPlay, color: "text-primary", view: "vod" },
  ]

  return (
    <div className="flex gap-3 px-5">
      {tiles.map((t) => (
        <button
          key={t.label}
          onClick={() => onTap(t.view)}
          className="flex-1 flex flex-col items-center gap-2 py-4 rounded-2xl glass-heavy transition-all hover:bg-white/[0.08] active:scale-[0.96]"
        >
          <t.icon className={`w-6 h-6 ${t.color}`} />
          <span className="text-xs font-semibold text-foreground/80">{t.label}</span>
          <div className="flex items-center gap-1">
            <div className="w-1 h-1 rounded-full bg-primary" />
            <span className="text-[10px] text-foreground/30">{t.count} {t.sub}</span>
          </div>
        </button>
      ))}
    </div>
  )
}

function SectionHeader({ title, bold, icon, onSeeAll }: { title: string; bold?: string; icon?: React.ReactNode; onSeeAll?: () => void }) {
  return (
    <div className="flex items-center justify-between px-5 mb-3">
      <div className="flex items-center gap-2">
        {icon}
        <h3 className="text-sm text-foreground/50 font-medium tracking-wide">
          {title} {bold && <span className="text-foreground font-bold">{bold}</span>}
        </h3>
      </div>
      {onSeeAll && (
        <button onClick={onSeeAll} className="flex items-center gap-0.5 text-[11px] text-foreground/30 hover:text-foreground/50 transition-colors">
          See all <ChevronRight className="w-3 h-3" />
        </button>
      )}
    </div>
  )
}

function PosterRow({
  items,
  onPress,
  size = "medium",
}: {
  items: TMDBMovie[]
  onPress: (item: TMDBMovie) => void
  size?: "small" | "medium" | "large"
}) {
  return (
    <div className="flex gap-3 overflow-x-auto scrollbar-none px-5 pb-2">
      {items.map((item) => (
        <PosterCard key={item.id} item={item} size={size} onPress={onPress} />
      ))}
    </div>
  )
}

export function HomeScreen({ onPlayChannel, onOpenCategories, onOpenSettings, onOpenSearch }: HomeScreenProps) {
  const profile = useProfileStore((s) => s.getActiveProfile())
  const {
    playlist,
    setPlaylist,
    isLoadingPlaylist,
    setLoadingPlaylist,
    playlistError,
    setPlaylistError,
    navigateTo,
    setSelectedContent,
  } = usePlayerStore()

  const { trending, popularMovies, popularTV, nowPlaying, topTV, upcoming, isLoading: tmdbLoading } = useTMDBData()

  const loadPlaylist = useCallback(async () => {
    if (!profile?.m3uUrl) return
    setLoadingPlaylist(true)
    setPlaylistError(null)
    try {
      const res = await fetch(profile.m3uUrl)
      if (!res.ok) throw new Error("Failed to load playlist")
      const text = await res.text()
      const parsed = parseM3U(text)
      setPlaylist(parsed)
    } catch (err) {
      setPlaylistError(err instanceof Error ? err.message : "Failed to load playlist")
    } finally {
      setLoadingPlaylist(false)
    }
  }, [profile?.m3uUrl, setPlaylist, setLoadingPlaylist, setPlaylistError])

  useEffect(() => {
    if (profile && !playlist) {
      loadPlaylist()
    }
  }, [profile, playlist, loadPlaylist])

  const handleContentPress = useCallback((item: TMDBMovie) => {
    setSelectedContent(item)
    navigateTo("detail")
  }, [setSelectedContent, navigateTo])

  const liveChannels = useMemo(() => playlist?.channels || [], [playlist])
  const channelCount = liveChannels.length
  const movieGroups = useMemo(() => {
    return playlist?.groups.filter(g => g.toLowerCase().includes("movie") || g.toLowerCase().includes("film")).length || 0
  }, [playlist])
  const seriesGroups = useMemo(() => {
    return playlist?.groups.filter(g => g.toLowerCase().includes("series") || g.toLowerCase().includes("show")).length || 0
  }, [playlist])

  return (
    <div className="flex flex-1 flex-col pb-28">
      {/* Header */}
      <div className="sticky top-0 z-20 px-5 pt-4 pb-3 safe-area-top" style={{
        background: "linear-gradient(to bottom, var(--background) 60%, transparent 100%)"
      }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onOpenCategories}
              className="flex h-10 w-10 items-center justify-center rounded-xl glass"
              aria-label="Open categories"
            >
              <Menu className="h-5 w-5 text-foreground/60" />
            </button>
            <div className="flex items-center gap-2">
              <Image
                src="/images/spacetv-logo.jpg"
                alt="Space TV"
                width={28}
                height={28}
                className="rounded-md"
                unoptimized
              />
              <div className="flex items-baseline gap-0.5">
                <span className="text-base font-bold tracking-tight text-foreground">SPACE</span>
                <span className="text-[7px] font-medium text-foreground/30 align-super">{"®"}</span>
                <span className="text-[8px] tracking-[0.15em] uppercase text-foreground/25 font-medium ml-1">TV</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenSettings}
              className="flex h-10 w-10 items-center justify-center rounded-xl glass"
              aria-label="Settings"
            >
              <Settings className="h-5 w-5 text-foreground/50" />
            </button>
            <button
              onClick={onOpenSearch}
              className="flex h-10 w-10 items-center justify-center rounded-xl glass"
              aria-label="Search"
            >
              <Search className="h-5 w-5 text-foreground/50" />
            </button>
          </div>
        </div>
      </div>

      {/* Loading state */}
      {tmdbLoading && (
        <div className="flex flex-1 items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary/40" />
            <p className="text-sm text-foreground/30">Loading content...</p>
          </div>
        </div>
      )}

      {!tmdbLoading && (
        <div className="flex flex-col gap-6 pt-2">
          {/* Dashboard tiles */}
          <DashboardTiles
            channelCount={channelCount}
            movieCount={popularMovies.length + nowPlaying.length}
            seriesCount={popularTV.length + topTV.length}
            onTap={(view) => navigateTo(view as any)}
          />

          {/* Live TV Preview */}
          <LiveTVPreview channels={liveChannels} onPlay={onPlayChannel} />

          {/* Hero banner from trending */}
          {trending.length > 0 && (
            <HeroBanner items={trending} onPress={handleContentPress} />
          )}

          {/* New / Trending */}
          {trending.length > 0 && (
            <div>
              <SectionHeader title="New" bold="& Trending" onSeeAll={() => navigateTo("search")} />
              <PosterRow items={trending.slice(0, 10)} onPress={handleContentPress} size="medium" />
            </div>
          )}

          {/* Movies */}
          {popularMovies.length > 0 && (
            <div>
              <SectionHeader title="Popular" bold="Movies" onSeeAll={() => navigateTo("search")} />
              <PosterRow items={popularMovies} onPress={handleContentPress} size="medium" />
            </div>
          )}

          {/* VOD - Now Playing */}
          {nowPlaying.length > 0 && (
            <div>
              <SectionHeader title="VOD" bold="Now Playing" />
              <PosterRow items={nowPlaying} onPress={handleContentPress} size="medium" />
            </div>
          )}

          {/* Popular TV */}
          {popularTV.length > 0 && (
            <div>
              <SectionHeader title="Popular" bold="TV Shows" onSeeAll={() => navigateTo("search")} />
              <PosterRow items={popularTV} onPress={handleContentPress} size="medium" />
            </div>
          )}

          {/* Upcoming */}
          {upcoming.length > 0 && (
            <div>
              <SectionHeader title="Coming" bold="Soon" />
              <PosterRow items={upcoming} onPress={handleContentPress} size="small" />
            </div>
          )}

          {/* Top Rated Series */}
          {topTV.length > 0 && (
            <div>
              <SectionHeader title="Top Rated" bold="Series" />
              <PosterRow items={topTV} onPress={handleContentPress} size="small" />
            </div>
          )}

          {/* Playlist info */}
          {playlist && (
            <div className="flex items-center justify-center py-4">
              <span className="text-[11px] text-foreground/15">
                {playlist.channels.length} channels loaded from M3U
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
