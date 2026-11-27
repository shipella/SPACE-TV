"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { motion } from "framer-motion"
import { Bell, ChevronDown, Heart, Loader2, Play, Search, SlidersHorizontal, Star, Tv } from "lucide-react"
import { PosterCard } from "@/components/home/poster-card"
import {
  GlassButton,
  GlassCard,
  GlassChip,
  GlassIconButton,
  GlassSectionHeader,
} from "@/components/ui/liquid-glass"
import { tagPlaylistHealth } from "@/lib/iptv-health"
import type { Channel } from "@/lib/m3u-parser"
import { loadProfilePlaylists } from "@/lib/profile-playlists"
import {
  getGenreNames,
  getNowPlayingMovies,
  getPopularMovies,
  getPopularTV,
  getReleaseYear,
  getTopRatedMovies,
  getTrending,
  tmdbImg,
  type TMDBMovie,
} from "@/lib/tmdb"
import { getContinueWatchingItems, getResolvedContinueWatchingItems } from "@/lib/continue-watching"
import { getTopAnime } from "@/lib/anime"
import { createWatchItem } from "@/lib/streaming"
import { usePlayerStore } from "@/store/use-player-store"
import { getProfilePlaylists, useProfileStore } from "@/store/use-profile-store"

interface HomeScreenProps {
  onPlayChannel: (channel: Channel) => void
  onOpenSettings: () => void
  onOpenSearch: () => void
}

const MOBILE_FILTERS = ["All", "Adventure", "Comedy", "Fantasy"]
const DESKTOP_FILTERS = ["All", "Action", "Adventure", "Comedy", "Crime", "Drama", "Fantasy", "Horror"]

function genreMatches(item: TMDBMovie, filter: string) {
  if (filter === "All") return true
  return getGenreNames(item.genre_ids || []).some((genre) => genre.toLowerCase().includes(filter.toLowerCase()))
}

function filterByGenre(items: TMDBMovie[], filter: string) {
  return items.filter((item) => genreMatches(item, filter))
}

function Shelf({
  title,
  items,
  onPress,
  onSeeAll,
  size = "medium",
}: {
  title: string
  items: TMDBMovie[]
  onPress: (item: TMDBMovie) => void
  onSeeAll: () => void
  size?: "small" | "medium" | "large"
}) {
  if (items.length === 0) return null

  return (
    <section>
      <GlassSectionHeader
        title={title}
        subtitle="Curated Row"
        action={<GlassButton variant="ghost" className="px-4 py-2.5 text-xs uppercase tracking-[0.22em]" onClick={onSeeAll}>See all</GlassButton>}
      />
      <div className="scrollbar-none flex gap-3 overflow-x-auto pb-1">
        {items.map((item) => (
          <PosterCard key={`${item.id}-${item.media_type || item.name || item.title}`} item={item} size={size} onPress={onPress} />
        ))}
      </div>
    </section>
  )
}

function LiveTile({ channel, onPlay }: { channel: Channel; onPlay: (channel: Channel) => void }) {
  return (
    <motion.button
      onClick={() => onPlay(channel)}
      whileHover={{ y: -2, scale: 1.01 }}
      whileTap={{ scale: 0.985 }}
      className="liquid-panel liquid-panel-medium flex items-center gap-3 rounded-[26px] px-3 py-3 text-left"
    >
      <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-[18px] bg-white/6">
        {channel.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={channel.logo} alt={channel.name} className="h-10 w-10 object-contain" crossOrigin="anonymous" />
        ) : (
          <Tv className="h-5 w-5 text-white/32" />
        )}
      </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-white">{channel.name}</div>
          <div className="flex items-center gap-2 pt-1">
            <span className={channel.streamStatus === "offline" ? "h-1.5 w-1.5 rounded-full bg-zinc-500" : channel.streamStatus === "live" ? "h-1.5 w-1.5 rounded-full bg-emerald-400" : "h-1.5 w-1.5 rounded-full bg-amber-300"} />
            <div className="truncate text-[11px] uppercase tracking-[0.18em] text-white/36">{channel.group || "Live"}</div>
          </div>
        </div>
    </motion.button>
  )
}

function useHomeFeeds() {
  const [trending, setTrending] = useState<TMDBMovie[]>([])
  const [newReleases, setNewReleases] = useState<TMDBMovie[]>([])
  const [popularMovies, setPopularMovies] = useState<TMDBMovie[]>([])
  const [popularTV, setPopularTV] = useState<TMDBMovie[]>([])
  const [topRated, setTopRated] = useState<TMDBMovie[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    Promise.all([
      getTrending("all", "day").catch(() => []),
      getNowPlayingMovies().catch(() => []),
      getPopularMovies().catch(() => []),
      getPopularTV().catch(() => []),
      getTopRatedMovies().catch(() => []),
    ]).then(([trend, nowPlaying, movies, tv, rated]) => {
      if (!mounted) return
      setTrending(trend.filter((item) => item.backdrop_path || item.poster_path))
      setNewReleases(nowPlaying)
      setPopularMovies(movies)
      setPopularTV(tv)
      setTopRated(rated)
      setLoading(false)
    })

    return () => {
      mounted = false
    }
  }, [])

  return { trending, newReleases, popularMovies, popularTV, topRated, loading }
}

export function HomeScreen({ onPlayChannel, onOpenSettings, onOpenSearch }: HomeScreenProps) {
  const profile = useProfileStore((state) => state.getActiveProfile())
  const {
    playlist,
    setPlaylist,
    setLoadingPlaylist,
    setPlaylistError,
    navigateTo,
    setSelectedContent,
    setBrowseSection,
    updateChannelStatus,
    playStreaming,
  } = usePlayerStore()
  const { trending, newReleases, popularMovies, popularTV, topRated, loading } = useHomeFeeds()
  const [heroIndex, setHeroIndex] = useState(0)
  const [activeFilter, setActiveFilter] = useState("All")
  const [continueWatching, setContinueWatching] = useState<import("@/lib/continue-watching").ContinueWatchingItem[]>([])
  const [animeItems, setAnimeItems] = useState<TMDBMovie[]>([])

  useEffect(() => {
    const pool = [...popularMovies, ...popularTV, ...trending]
    const local = getContinueWatchingItems(pool)
    if (local.length > 0) {
      setContinueWatching(local)
      return
    }
    getResolvedContinueWatchingItems()
      .then(setContinueWatching)
      .catch(() => {})
  }, [popularMovies, popularTV, trending])

  useEffect(() => {
    getTopAnime(1).then(setAnimeItems).catch(() => {})
  }, [])

  useEffect(() => {
    const profilePlaylists = getProfilePlaylists(profile)
    if (!profile || profilePlaylists.length === 0 || (playlist && playlist.channels.length > 0)) return

    let active = true
    setLoadingPlaylist(true)
    setPlaylistError(null)

    loadProfilePlaylists(profile)
      .then((parsed) => {
        if (!active) return
        setPlaylist(parsed)
        void tagPlaylistHealth(parsed, (channelId, status) => {
          if (!active) return
          updateChannelStatus(channelId, status)
        })
      })
      .catch((error: unknown) => {
        if (!active) return
        setPlaylistError(error instanceof Error ? error.message : "Failed to load playlist")
      })
      .finally(() => {
        if (active) setLoadingPlaylist(false)
      })

    return () => {
      active = false
    }
  }, [playlist, profile, setLoadingPlaylist, setPlaylist, setPlaylistError, updateChannelStatus])

  const handleSelect = useCallback(
    (item: TMDBMovie) => {
      setSelectedContent(item)
      navigateTo("detail")
    },
    [navigateTo, setSelectedContent],
  )

  const handleOpenBrowse = useCallback(
    (section: "new" | "movies" | "series" | "anime", title: string) => {
      setBrowseSection(section, title)
      navigateTo("browse")
    },
    [navigateTo, setBrowseSection],
  )

  const handlePlayContinue = useCallback(
    (cwItem: import("@/lib/continue-watching").ContinueWatchingItem) => {
      const mediaType = cwItem.record?.mediaType === "anime" ? "tv" : (cwItem.record?.mediaType || "tv")
      const title = cwItem.item.title || cwItem.item.name || ""
      const poster = tmdbImg(cwItem.item.poster_path, "w342")
      const backdrop = tmdbImg(cwItem.item.backdrop_path, "w1280")
      const watchItem = createWatchItem(cwItem.item.id, mediaType, title, poster, backdrop)
      playStreaming(watchItem)
    },
    [playStreaming],
  )

  const handleSelectAnime = useCallback(
    (item: TMDBMovie) => {
      setSelectedContent({ ...item, media_type: "anime" })
      navigateTo("detail")
    },
    [navigateTo, setSelectedContent],
  )

  const filteredTrending = useMemo(() => filterByGenre(trending, activeFilter), [activeFilter, trending])
  const filteredNewReleases = useMemo(() => filterByGenre(newReleases, activeFilter), [activeFilter, newReleases])
  const filteredPopularMovies = useMemo(() => filterByGenre(popularMovies, activeFilter), [activeFilter, popularMovies])
  const filteredPopularTV = useMemo(() => filterByGenre(popularTV, activeFilter), [activeFilter, popularTV])
  const filteredTopRated = useMemo(() => filterByGenre(topRated, activeFilter), [activeFilter, topRated])

  const heroItems = useMemo(() => {
    const source = filteredTrending.length > 0 ? filteredTrending : trending
    return source.slice(0, 5)
  }, [filteredTrending, trending])

  useEffect(() => {
    setHeroIndex(0)
  }, [activeFilter])

  useEffect(() => {
    if (heroItems.length < 2) return
    const timer = window.setInterval(() => {
      setHeroIndex((current) => (current + 1) % heroItems.length)
    }, 4200)

    return () => window.clearInterval(timer)
  }, [heroItems])

  const activeHero = heroItems[heroIndex] || heroItems[0]
  const stackedHeroes = useMemo(
    () => heroItems.filter((_, index) => index !== heroIndex).slice(0, 2),
    [heroIndex, heroItems],
  )
  const liveChannels = useMemo(() => (playlist?.channels || []).slice(0, 6), [playlist])
  const profileName = profile?.name || "Guest"

  if (loading) {
    return (
      <div className="relative flex flex-1 items-center justify-center px-5">
        <div className="screen-sheen" />
        <GlassCard className="flex items-center gap-3 rounded-full px-5 py-3 text-sm text-white/64">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading catalogue
        </GlassCard>
      </div>
    )
  }

  return (
    <div className="relative flex flex-1 flex-col overflow-y-auto pb-32 lg:pb-10">
      <div className="screen-sheen" />

      <div className="lg:hidden px-5 pt-5 safe-area-top">
        <button
          onClick={onOpenSearch}
          className="glass-heavy flex w-full items-center gap-3 rounded-[28px] px-4 py-4 text-left shadow-[0_12px_34px_rgba(0,0,0,0.22)]"
        >
          <Search className="h-5 w-5 text-white/48" />
          <span className="min-w-0 flex-1 truncate text-[15px] text-white/48">Movies, series, shows...</span>
          <div className="h-7 w-px bg-white/10" />
          <SlidersHorizontal className="h-5 w-5 text-white/68" />
        </button>

        <div className="scrollbar-none mt-5 flex gap-3 overflow-x-auto pb-1">
          {MOBILE_FILTERS.map((filter) => {
            const active = activeFilter === filter
            return (
              <GlassChip
                key={filter}
                onClick={() => setActiveFilter(filter)}
                active={active}
                className="whitespace-nowrap"
              >
                {filter}
              </GlassChip>
            )
          })}
        </div>
      </div>

      <div className="lg:hidden px-5 pt-6">
        {activeHero && (
          <>
            <motion.button
              onClick={() => handleSelect(activeHero)}
              whileHover={{ y: -2, scale: 1.005 }}
              whileTap={{ scale: 0.99 }}
              className="liquid-panel liquid-panel-strong relative block w-full overflow-hidden rounded-[38px] text-left"
            >
              <div className="relative aspect-[1.62]">
                <Image
                  src={tmdbImg(activeHero.backdrop_path || activeHero.poster_path, "w1280") || ""}
                  alt={activeHero.title || activeHero.name || "Featured"}
                  fill
                  className="object-cover"
                  unoptimized
                />
                <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,10,18,0.08),rgba(5,10,18,0.18)_30%,rgba(5,10,18,0.92)_100%)]" />
                <div className="absolute inset-x-5 top-5 flex items-center justify-between">
                  <span className="liquid-button liquid-button-ghost inline-flex rounded-full px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-white">
                    Featured
                  </span>
                  <span className="liquid-icon-button inline-flex h-9 w-9 items-center justify-center rounded-full text-white/78">
                    <Heart className="h-4 w-4 text-white/78" />
                  </span>
                </div>
                <div className="absolute inset-x-0 bottom-0 p-5">
                  <h2 className="max-w-[12rem] text-[31px] font-semibold leading-[0.95] tracking-[-0.06em] text-white">
                    {activeHero.title || activeHero.name}
                  </h2>
                  <div className="mt-3 flex items-center gap-2 text-[11px] text-white/64">
                    <span>{getReleaseYear(activeHero) || "New"}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-amber-300">
                      <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                      {activeHero.vote_average.toFixed(1)}
                    </span>
                  </div>
                </div>
              </div>
            </motion.button>
            <div className="mt-4 flex justify-center gap-2">
              {heroItems.map((item, index) => (
                <button
                  key={item.id}
                  onClick={() => setHeroIndex(index)}
                  aria-label={`Show hero ${index + 1}`}
                  className={index === heroIndex ? "h-2 w-2 rounded-full bg-white" : "h-2 w-2 rounded-full bg-white/20"}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <div className="lg:hidden space-y-8 px-5 pb-6 pt-7">
        {continueWatching.length > 0 && (
          <section>
            <GlassSectionHeader
              title="Continue Watching"
              subtitle="Resume playback"
            />
            <div className="scrollbar-none flex gap-3 overflow-x-auto pb-1">
              {continueWatching.map((cw) => (
                <button
                  key={`cw-${cw.item.id}`}
                  onClick={() => handlePlayContinue(cw)}
                  className="relative w-[140px] shrink-0"
                >
                  <div className="relative aspect-[2/3] overflow-hidden rounded-[22px] bg-white/6">
                    {cw.item.poster_path ? (
                      <Image src={tmdbImg(cw.item.poster_path, "w342") || ""} alt={cw.item.title || cw.item.name || ""} fill className="object-cover" unoptimized />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-white/28">No art</div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-1 bg-white/10">
                      <div className="h-full bg-amber-400" style={{ width: `${Math.round(cw.progress * 100)}%` }} />
                    </div>
                  </div>
                  <div className="mt-2 text-center">
                    <div className="line-clamp-2 text-xs font-semibold text-white">{cw.item.title || cw.item.name}</div>
                    <div className="mt-0.5 text-[10px] text-white/42">{cw.progressText}</div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        <Shelf title="New" items={filteredNewReleases.slice(0, 10)} onPress={handleSelect} onSeeAll={() => handleOpenBrowse("new", "New Releases")} />
        <Shelf title="Movies" items={filteredPopularMovies.slice(0, 10)} onPress={handleSelect} onSeeAll={() => handleOpenBrowse("movies", "Movies")} />
        <Shelf title="Series" items={filteredPopularTV.slice(0, 10)} onPress={handleSelect} onSeeAll={() => handleOpenBrowse("series", "TV Series")} />

        {animeItems.length > 0 && (
          <section>
            <GlassSectionHeader
              title="Anime"
              subtitle="Top picks"
              action={<GlassButton variant="ghost" className="px-4 py-2.5 text-xs uppercase tracking-[0.22em]" onClick={() => handleOpenBrowse("anime", "Anime")}>See all</GlassButton>}
            />
            <div className="scrollbar-none flex gap-3 overflow-x-auto pb-1">
              {animeItems.slice(0, 10).map((item) => (
                <PosterCard key={`anime-${item.id}`} item={item} size="medium" onPress={handleSelectAnime} />
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="hidden lg:block px-6 pt-6">
        <GlassCard className="mx-auto w-full max-w-[1480px] rounded-[44px] p-6 xl:p-7" intensity="strong">
          <div className="flex items-center gap-4">
            <GlassButton className="h-14 gap-3 rounded-[22px] px-5 text-base" onClick={onOpenSearch}>
              <span className="text-base font-semibold">Movies</span>
              <ChevronDown className="h-4 w-4 text-white/52" />
            </GlassButton>

            <button
              onClick={onOpenSearch}
              className="glass-heavy flex h-14 flex-1 items-center gap-3 rounded-[20px] px-5 text-left"
            >
              <Search className="h-5 w-5 text-white/40" />
              <span className="min-w-0 flex-1 truncate text-base text-white/44">Movies, series, shows...</span>
              <div className="h-8 w-px bg-white/10" />
              <SlidersHorizontal className="h-5 w-5 text-white/58" />
            </button>

            <GlassIconButton onClick={onOpenSettings} className="h-14 w-14 rounded-[20px] text-white/82">
              <Bell className="h-5 w-5" />
            </GlassIconButton>

            <GlassButton onClick={onOpenSettings} className="h-14 gap-3 rounded-[24px] px-3.5 text-left text-white">
              <div className="relative h-10 w-10 overflow-hidden rounded-full bg-white/10">
                <Image src="/images/spacetv-logo.jpg" alt="Space TV profile" fill className="object-cover" unoptimized />
              </div>
              <div>
                <div className="text-sm font-semibold">{profileName}</div>
                <div className="text-[11px] uppercase tracking-[0.22em] text-amber-200/72">Premium</div>
              </div>
              <ChevronDown className="h-4 w-4 text-white/50" />
            </GlassButton>
          </div>

          {activeHero && (
            <div className="mt-6 grid grid-cols-[minmax(0,1fr)_180px] gap-4 xl:grid-cols-[minmax(0,1fr)_210px]">
              <button
                onClick={() => handleSelect(activeHero)}
                className="relative overflow-hidden rounded-[34px] border border-white/10 text-left shadow-[0_26px_70px_rgba(0,0,0,0.3)]"
              >
                <div className="relative aspect-[2.06]">
                  <Image
                    src={tmdbImg(activeHero.backdrop_path || activeHero.poster_path, "w1280") || ""}
                    alt={activeHero.title || activeHero.name || "Featured"}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(5,10,18,0.04),rgba(5,10,18,0.12)_24%,rgba(5,10,18,0.9)_100%)]" />
                  <div className="absolute left-5 top-5 flex flex-wrap gap-2">
                    <span className="rounded-full bg-white/18 px-3 py-1 text-[11px] font-semibold text-white/90">{getReleaseYear(activeHero) || "New"}</span>
                    <span className="rounded-full bg-white/18 px-3 py-1 text-[11px] font-semibold text-white/90">{(activeHero.first_air_date ? "Series" : "Movie")}</span>
                    <span className="rounded-full bg-white/18 px-3 py-1 text-[11px] font-semibold text-white/90">{activeHero.vote_average.toFixed(1)}</span>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6">
                    <div>
                      <h2 className="max-w-[18rem] text-[38px] font-semibold leading-[0.94] tracking-[-0.06em] text-white">
                        {activeHero.title || activeHero.name}
                      </h2>
                      <p className="mt-3 max-w-[24rem] text-sm leading-6 text-white/62 line-clamp-2">
                        {activeHero.overview || "Curated for tonight's watchlist."}
                      </p>
                      <div className="mt-5 inline-flex items-center gap-3 rounded-full bg-white/14 px-4 py-3 text-white">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20">
                          <Play className="ml-0.5 h-4 w-4 fill-white text-white" />
                        </span>
                        <span>
                          <span className="block text-base font-semibold">Open details</span>
                          <span className="block text-xs text-white/58">Explore trailer and cast</span>
                        </span>
                      </div>
                    </div>

                    <span className="glass flex h-14 w-14 items-center justify-center rounded-full text-white">
                      <Heart className="h-5 w-5" />
                    </span>
                  </div>
                </div>
              </button>

              <div className="flex flex-col gap-4">
                {stackedHeroes.map((item, index) => (
                  <button
                    key={item.id}
                    onClick={() => setHeroIndex(heroItems.findIndex((hero) => hero.id === item.id))}
                    className="relative overflow-hidden rounded-[28px] border border-white/10 text-left shadow-[0_16px_40px_rgba(0,0,0,0.22)]"
                  >
                    <div className="relative aspect-[0.74]">
                      <Image
                        src={tmdbImg(item.poster_path || item.backdrop_path, "w500") || ""}
                        alt={item.title || item.name || "Preview"}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-4">
                        <div className="mb-1 text-[10px] uppercase tracking-[0.24em] text-white/40">Queue {index + 1}</div>
                        <div className="line-clamp-2 text-sm font-semibold leading-tight text-white">{item.title || item.name}</div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="scrollbar-none mt-6 flex gap-3 overflow-x-auto pb-1">
            {DESKTOP_FILTERS.map((filter) => {
              const active = activeFilter === filter
              return (
                <GlassChip
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  active={active}
                  className="whitespace-nowrap"
                >
                  {filter}
                </GlassChip>
              )
            })}
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-8">
              {continueWatching.length > 0 && (
                <section>
                  <GlassSectionHeader title="Continue Watching" subtitle="Resume playback" />
                  <div className="scrollbar-none flex gap-3 overflow-x-auto pb-1">
                    {continueWatching.map((cw) => (
                      <button
                        key={`cw-${cw.item.id}`}
                        onClick={() => handlePlayContinue(cw)}
                        className="relative w-[150px] shrink-0"
                      >
                        <div className="relative aspect-[2/3] overflow-hidden rounded-[22px] bg-white/6">
                          {cw.item.poster_path ? (
                            <Image src={tmdbImg(cw.item.poster_path, "w342") || ""} alt={cw.item.title || cw.item.name || ""} fill className="object-cover" unoptimized />
                          ) : (
                            <div className="flex h-full items-center justify-center text-xs text-white/28">No art</div>
                          )}
                          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/10">
                            <div className="h-full bg-amber-400" style={{ width: `${Math.round(cw.progress * 100)}%` }} />
                          </div>
                        </div>
                        <div className="mt-2 text-center">
                          <div className="line-clamp-2 text-xs font-semibold text-white">{cw.item.title || cw.item.name}</div>
                          <div className="mt-0.5 text-[10px] text-white/42">{cw.progressText}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              <Shelf title="New" items={filteredNewReleases.slice(0, 12)} onPress={handleSelect} onSeeAll={() => handleOpenBrowse("new", "New Releases")} size="large" />
              <Shelf title="Movies" items={filteredPopularMovies.slice(0, 12)} onPress={handleSelect} onSeeAll={() => handleOpenBrowse("movies", "Movies")} size="large" />
              <Shelf title="Series" items={filteredPopularTV.slice(0, 12)} onPress={handleSelect} onSeeAll={() => handleOpenBrowse("series", "TV Series")} size="large" />
              <Shelf title="Anime" items={animeItems.slice(0, 12)} onPress={handleSelectAnime} onSeeAll={() => handleOpenBrowse("anime", "Anime")} size="large" />
            </div>

            <aside className="space-y-4">
              <GlassCard className="rounded-[34px] p-5" intensity="strong">
                <GlassSectionHeader title="Top Rated" subtitle="Curated" className="mb-4" />
                <div className="space-y-3">
                  {filteredTopRated.slice(0, 3).map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleSelect(item)}
                      className="flex w-full items-center gap-3 rounded-[22px] bg-white/[0.04] p-3 text-left transition-transform duration-200 active:scale-[0.99]"
                    >
                      <div className="relative h-24 w-16 shrink-0 overflow-hidden rounded-[16px] bg-white/6">
                        {item.poster_path ? (
                          <Image src={tmdbImg(item.poster_path, "w342") || ""} alt={item.title || item.name || "Top rated"} fill className="object-cover" unoptimized />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] text-white/28">Top</div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="line-clamp-2 text-sm font-semibold text-white">{item.title || item.name}</div>
                        <div className="mt-2 flex items-center gap-2 text-[11px] text-white/44">
                          <span>{getReleaseYear(item) || "Now"}</span>
                          <span>•</span>
                          <span className="flex items-center gap-1 text-amber-300">
                            <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
                            {item.vote_average.toFixed(1)}
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </GlassCard>

              {liveChannels.length > 0 && (
                <GlassCard className="rounded-[34px] p-5" intensity="strong">
                  <GlassSectionHeader title="Live Picks" subtitle="M3U" className="mb-4" />
                  <div className="space-y-3">
                    {liveChannels.slice(0, 4).map((channel) => (
                      <LiveTile key={channel.id} channel={channel} onPlay={onPlayChannel} />
                    ))}
                  </div>
                </GlassCard>
              )}
            </aside>
          </div>
        </GlassCard>
      </div>
    </div>
  )
}
