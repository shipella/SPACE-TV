"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import { motion } from "framer-motion"
import { Check, ChevronDown, Clock, Heart, Search, SlidersHorizontal, Star, Tv, X } from "lucide-react"
import { PosterCard } from "@/components/home/poster-card"
import {
  GlassButton,
  GlassCard,
  GlassChip,
  GlassIconButton,
  GlassModal,
  GlassSectionHeader,
} from "@/components/ui/liquid-glass"
import { t } from "@/lib/app-language"
import type { Channel } from "@/lib/m3u-parser"
import {
  discoverByProvider,
  discoverMovies,
  discoverRecent,
  discoverTV,
  getMovieDetails,
  getReleaseYear,
  getTrending,
  getTVDetails,
  searchMovies,
  searchTV,
  tmdbImg,
  WATCH_PROVIDERS,
  type TMDBDetail,
  type TMDBMovie,
} from "@/lib/tmdb"
import { getFavorites } from "@/lib/user-data"
import { usePlayerStore } from "@/store/use-player-store"

interface SearchScreenProps {
  onBack: () => void
  onPlayChannel: (channel: Channel) => void
}

const QUICK_FILTERS = ["All", "Adventure", "Comedy", "Fantasy"]
const CONTENT_TYPES = ["Movies", "Series", "TV shows"] as const
const GENRE_NAME_TO_ID: Record<string, number> = {
  Action: 28,
  Adventure: 12,
  Comedy: 35,
  Crime: 80,
  Drama: 18,
  Fantasy: 14,
  Horror: 27,
  Romance: 10749,
}
const GENRES = Object.keys(GENRE_NAME_TO_ID)
const YEARS = ["2025 - 2022", "2021 - 2018", "2017 - 2010", "Before 2010"]

function FilterChip({ label, active, onClick, icon }: { label: string; active: boolean; onClick: () => void; icon?: React.ReactNode }) {
  return (
    <GlassChip active={active} onClick={onClick} className="whitespace-nowrap px-2.5 py-1 text-xs">
      {icon}
      {label}
    </GlassChip>
  )
}

function mapDetailToMovie(detail: TMDBDetail, mediaType: "movie" | "tv"): TMDBMovie {
  return {
    id: detail.id,
    title: detail.title || detail.name || "Untitled",
    name: detail.name,
    overview: detail.overview,
    poster_path: detail.poster_path,
    backdrop_path: detail.backdrop_path,
    release_date: detail.release_date,
    first_air_date: detail.first_air_date,
    vote_average: detail.vote_average,
    genre_ids: detail.genres.map((genre) => genre.id),
    media_type: mediaType,
  }
}

function TitleListCard({ item, onPress }: { item: TMDBMovie; onPress: (item: TMDBMovie) => void }) {
  const poster = tmdbImg(item.poster_path, "w342")
  const title = item.title || item.name || "Untitled"

  return (
    <motion.button whileHover={{ y: -2, scale: 1.005 }} whileTap={{ scale: 0.99 }} onClick={() => onPress(item)} className="liquid-panel liquid-panel-medium flex w-full items-center gap-4 rounded-[28px] p-3 text-left">
      <div className="relative h-24 w-16 shrink-0 overflow-hidden rounded-[16px] bg-white/6">
        {poster ? <Image src={poster} alt={title} fill className="object-cover" unoptimized /> : <div className="flex h-full items-center justify-center text-[11px] text-white/28">No art</div>}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-base font-semibold text-white">{title}</div>
        <div className="mt-2 flex items-center gap-2 text-[11px] text-white/44">
          <span>{getReleaseYear(item) || "Now"}</span>
          {item.vote_average > 0 && (
            <span className="flex items-center gap-1 text-amber-300">
              <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
              {item.vote_average.toFixed(1)}
            </span>
          )}
        </div>
        <div className="mt-2 line-clamp-2 text-sm leading-6 text-white/48">{item.overview || "Open details for more information."}</div>
      </div>
    </motion.button>
  )
}

function FavoriteChannelCard({ channel, onPlay }: { channel: Channel; onPlay: (channel: Channel) => void }) {
  return (
    <motion.button whileHover={{ y: -2, scale: 1.005 }} whileTap={{ scale: 0.99 }} onClick={() => onPlay(channel)} className="liquid-panel liquid-panel-medium flex w-full items-center gap-4 rounded-[28px] p-3 text-left">
      <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-[18px] bg-white/6">
        {channel.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={channel.logo} alt={channel.name} className="h-10 w-10 object-contain" crossOrigin="anonymous" />
        ) : (
          <Tv className="h-5 w-5 text-white/32" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-base font-semibold text-white">{channel.name}</div>
        <div className="mt-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-white/40">
          <span className={channel.streamStatus === "offline" ? "h-1.5 w-1.5 rounded-full bg-zinc-500" : channel.streamStatus === "live" ? "h-1.5 w-1.5 rounded-full bg-emerald-400" : "h-1.5 w-1.5 rounded-full bg-amber-300"} />
          <span className="truncate">{channel.group || "Live TV"}</span>
        </div>
      </div>
    </motion.button>
  )
}

export function SearchScreen({ onBack: _onBack, onPlayChannel }: SearchScreenProps) {
  const { setSelectedContent, navigateTo, favorites, playlist, viewMode, appLanguage } = usePlayerStore()
  const [query, setQuery] = useState("")
  const [loading, setLoading] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [featured, setFeatured] = useState<TMDBMovie | null>(null)
  const [curated, setCurated] = useState<TMDBMovie[]>([])
  const [results, setResults] = useState<TMDBMovie[]>([])
  const [favoriteTitles, setFavoriteTitles] = useState<TMDBMovie[]>([])
  const [selectedQuick, setSelectedQuick] = useState("All")
  const [selectedContentType, setSelectedContentType] = useState<string>("Movies")
  const [selectedGenres, setSelectedGenres] = useState<string[]>(["Adventure", "Comedy", "Fantasy"])
  const [selectedYear, setSelectedYear] = useState(YEARS[0])
  const [sortBy, setSortBy] = useState("popularity.desc")
  const [ratingRange, setRatingRange] = useState<[number, number]>([2, 10])
  const [onlyUnviewed, setOnlyUnviewed] = useState(false)
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [recent, setRecent] = useState(false)
  const [selectedProvider, setSelectedProvider] = useState<number | null>(null)
  const debounceRef = useRef<number | null>(null)

  const discoveryActive = recent || selectedProvider !== null || selectedQuick !== "All"

  useEffect(() => {
    getTrending("all", "day")
      .then((items) => {
        const filtered = items.filter((item) => item.poster_path)
        setFeatured(filtered[0] || null)
        setCurated(filtered.slice(1, 13))
      })
      .catch(() => {})
  }, [])

  const refreshFavoriteTitles = useCallback(async () => {
    try {
      const items = await getFavorites()
      const details = await Promise.all(
        items.map(async (item) => {
          try {
            return item.media_type === "movie"
              ? mapDetailToMovie(await getMovieDetails(item.tmdb_id), "movie")
              : mapDetailToMovie(await getTVDetails(item.tmdb_id), "tv")
          } catch {
            return null
          }
        }),
      )
      setFavoriteTitles(details.filter(Boolean) as TMDBMovie[])
    } catch {
      setFavoriteTitles([])
    }
  }, [])

  useEffect(() => {
    void refreshFavoriteTitles()
  }, [refreshFavoriteTitles])

  useEffect(() => {
    if (favoritesOnly) {
      void refreshFavoriteTitles()
    }
  }, [favoritesOnly, refreshFavoriteTitles])

  const applyClientFilters = useCallback(
    (items: TMDBMovie[]) => {
      let filtered = items.filter((item) => {
        const matchesGenres = selectedGenres.length === 0 || item.genre_ids?.some((id) => selectedGenres.map((genre) => GENRE_NAME_TO_ID[genre]).includes(id))
        const matchesRating = item.vote_average >= ratingRange[0] && item.vote_average <= ratingRange[1]
        const isSeries = Boolean(item.first_air_date || item.media_type === "tv")
        const matchesType = selectedContentType === "Movies" ? !isSeries : isSeries
        return matchesGenres && matchesRating && matchesType
      })

      filtered = [...filtered].sort((a, b) => sortBy === "vote_average.desc" ? b.vote_average - a.vote_average : (b.popularity || 0) - (a.popularity || 0))
      return filtered
    },
    [ratingRange, selectedContentType, selectedGenres, sortBy],
  )

  const runSearch = useCallback(
    async (value: string) => {
      if (value.trim().length < 2) {
        setResults([])
        return
      }

      setLoading(true)
      try {
        const isMovie = selectedContentType !== "TV shows" && selectedContentType !== "Series"
        const data = isMovie ? await searchMovies(value.trim()) : await searchTV(value.trim())
        setResults(applyClientFilters(data.results))
      } catch {
        setResults([])
      } finally {
        setLoading(false)
      }
    },
    [applyClientFilters, selectedContentType],
  )

  const handleQueryChange = (value: string) => {
    setQuery(value)
    if (debounceRef.current) window.clearTimeout(debounceRef.current)
    debounceRef.current = window.setTimeout(() => {
      runSearch(value)
    }, 350)
  }

  const handleSelect = (item: TMDBMovie) => {
    setSelectedContent(item)
    navigateTo("detail")
  }

  useEffect(() => {
    if (favoritesOnly) return
    if (query.trim().length >= 2) return

    if (!discoveryActive) {
      setResults([])
      return
    }

    let cancelled = false
    setLoading(true)

    const isMovieType = selectedContentType !== "TV shows" && selectedContentType !== "Series"
    const params: Record<string, string> = {}

    if (selectedProvider !== null) {
      params["with_watch_providers"] = String(selectedProvider)
      params["watch_region"] = "US"
      if (recent) {
        params.sort_by = isMovieType ? "primary_release_date.desc" : "first_air_date.desc"
        params["vote_count.gte"] = "50"
      }
      const genre = selectedQuick !== "All" ? String(GENRE_NAME_TO_ID[selectedQuick] || "") : ""
      if (genre) params.with_genres = genre

      const fetchFn = isMovieType ? discoverMovies : discoverByProvider
      fetchFn(params)
        .then((data) => { if (!cancelled) setResults(applyClientFilters(data.results)) })
        .catch(() => { if (!cancelled) setResults([]) })
        .finally(() => { if (!cancelled) setLoading(false) })
      return
    }

    if (recent) {
      params.sort_by = isMovieType ? "primary_release_date.desc" : "first_air_date.desc"
      params["vote_count.gte"] = "50"
      const genre = selectedQuick !== "All" ? String(GENRE_NAME_TO_ID[selectedQuick] || "") : ""
      if (genre) params.with_genres = genre

      const fetchFn = isMovieType ? discoverRecent : discoverTV
      fetchFn(params)
        .then((data) => { if (!cancelled) setResults(applyClientFilters(data.results)) })
        .catch(() => { if (!cancelled) setResults([]) })
        .finally(() => { if (!cancelled) setLoading(false) })
      return
    }

    discoverMovies({ with_genres: String(GENRE_NAME_TO_ID[selectedQuick] || "") })
      .then((data) => { if (!cancelled) setResults(applyClientFilters(data.results)) })
      .catch(() => { if (!cancelled) setResults([]) })
      .finally(() => { if (!cancelled) setLoading(false) })
  }, [applyClientFilters, discoveryActive, favoritesOnly, query, recent, selectedContentType, selectedProvider, selectedQuick])

  const favoriteChannels = useMemo(() => {
    const channels = playlist?.channels || []
    return channels.filter((channel) => favorites.includes(channel.id))
  }, [favorites, playlist])

  const visibleFavoriteTitles = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return applyClientFilters(
      favoriteTitles.filter((item) => {
        const title = `${item.title || item.name || ""} ${item.overview || ""}`.toLowerCase()
        return !normalized || title.includes(normalized)
      }),
    )
  }, [applyClientFilters, favoriteTitles, query])

  const visibleFavoriteChannels = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return favoriteChannels.filter((channel) => {
      const text = `${channel.name} ${channel.group || ""}`.toLowerCase()
      return !normalized || text.includes(normalized)
    })
  }, [favoriteChannels, query])

  const visibleCards = useMemo(() => {
    if (favoritesOnly) return visibleFavoriteTitles
    const base = query.trim().length >= 2 ? results : discoveryActive && results.length > 0 ? results : curated
    return applyClientFilters(base)
  }, [applyClientFilters, curated, discoveryActive, favoritesOnly, query, results, visibleFavoriteTitles])

  return (
    <div className="relative flex flex-1 flex-col overflow-y-auto pb-32 pt-5 safe-area-top">
      <div className="screen-sheen" />

      <div className="px-5">
        <div className="glass-heavy flex items-center gap-3 rounded-[24px] px-4 py-3.5">
          <Search className="h-5 w-5 text-white/46" />
          <input
            value={query}
            onChange={(event) => handleQueryChange(event.target.value)}
            placeholder={t(appLanguage, "searchPlaceholder")}
            className="min-w-0 flex-1 bg-transparent text-[15px] text-white placeholder:text-white/34 focus:outline-none"
          />
          <div className="h-7 w-px bg-white/10" />
          <button onClick={() => setShowFilters(true)} className="flex h-8 w-8 items-center justify-center text-white/66">
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex flex-col gap-2">
          <div className="scrollbar-none flex gap-1.5 overflow-x-auto pb-1">
            <FilterChip label={t(appLanguage, "favorites")} active={favoritesOnly} onClick={() => void setFavoritesOnly((value) => !value)} icon={<Heart className={favoritesOnly ? "h-3.5 w-3.5 fill-current" : "h-3.5 w-3.5"} />} />
            <FilterChip label="Recent" active={recent} onClick={() => setRecent((value) => !value)} icon={<Clock className={recent ? "h-3.5 w-3.5" : "h-3.5 w-3.5"} />} />
            {QUICK_FILTERS.map((filter) => (
              <FilterChip key={filter} label={filter} active={selectedQuick === filter} onClick={() => setSelectedQuick(filter)} />
            ))}
          </div>

          <div>
            <div className="mb-1.5 text-[11px] uppercase tracking-[0.2em] text-white/38">Where to watch</div>
            <div className="scrollbar-none flex gap-1.5 overflow-x-auto pb-1">
              {WATCH_PROVIDERS.map((provider) => (
                <FilterChip
                  key={provider.id}
                  label={provider.label}
                  active={selectedProvider === provider.id}
                  onClick={() => setSelectedProvider((current) => (current === provider.id ? null : provider.id))}
                  icon={selectedProvider === provider.id ? <Check className="h-3.5 w-3.5" /> : undefined}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {!favoritesOnly && !discoveryActive && query.trim().length < 2 && featured && (
        <div className="px-5 pt-5">
          <button onClick={() => handleSelect(featured)} className="relative block w-full overflow-hidden rounded-[30px] border border-white/8 bg-[#1e2419] shadow-[0_24px_40px_rgba(0,0,0,0.24)]">
            <div className="relative aspect-[1.78]">
              <Image src={tmdbImg(featured.backdrop_path || featured.poster_path, "w1280") || ""} alt={featured.title || featured.name || "Featured"} fill className="object-cover" unoptimized />
              <div className="absolute inset-0 bg-gradient-to-r from-black/18 via-transparent to-black/10" />
            </div>
          </button>
          <div className="mt-3 flex justify-center gap-2">
            {[0, 1, 2, 3, 4].map((item) => (
              <span key={item} className={item === 1 ? "h-1.5 w-1.5 rounded-full bg-white" : "h-1.5 w-1.5 rounded-full bg-white/22"} />
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-7 px-5 pt-6">
        {favoritesOnly ? (
          <>
            {visibleFavoriteChannels.length > 0 && (
              <div>
                <GlassSectionHeader title={t(appLanguage, "favoriteChannels")} subtitle="Saved IPTV" action={<span className="text-[15px] text-white/42">{visibleFavoriteChannels.length}</span>} />
                <div className="space-y-3">
                  {visibleFavoriteChannels.map((channel) => (
                    <FavoriteChannelCard key={channel.id} channel={channel} onPlay={onPlayChannel} />
                  ))}
                </div>
              </div>
            )}

            {visibleFavoriteTitles.length > 0 && (
              <div>
                <GlassSectionHeader title={t(appLanguage, "favoriteTitles")} subtitle="Saved TMDB" action={<span className="text-[15px] text-white/42">{visibleFavoriteTitles.length}</span>} />

                {viewMode === "grid" ? (
                  <div className="grid grid-cols-3 gap-x-3 gap-y-6 pb-3">
                    {visibleFavoriteTitles.map((item) => (
                      <PosterCard key={`${item.id}-${item.media_type}`} item={item} onPress={handleSelect} size="small" />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3 pb-3">
                    {visibleFavoriteTitles.map((item) => (
                      <TitleListCard key={`${item.id}-${item.media_type}`} item={item} onPress={handleSelect} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {visibleFavoriteChannels.length === 0 && visibleFavoriteTitles.length === 0 && (
              <GlassCard className="rounded-[30px] px-5 py-8 text-center text-sm text-white/54">{t(appLanguage, "noFavorites")}</GlassCard>
            )}
          </>
        ) : (
          <>
            {query.trim().length < 2 && !discoveryActive && (
              <>
                <div>
                  <GlassSectionHeader title="New" subtitle="Discovery" action={<span className="text-[15px] text-white/42">See all</span>} />
                  <div className="scrollbar-none flex gap-3 overflow-x-auto pb-1">
                    {visibleCards.slice(0, 6).map((item) => (
                      <PosterCard key={`new-${item.id}`} item={item} onPress={handleSelect} />
                    ))}
                  </div>
                </div>

                <div>
                  <GlassSectionHeader title="Movies" subtitle="Curated" action={<span className="text-[15px] text-white/42">See all</span>} />
                  <div className="scrollbar-none flex gap-3 overflow-x-auto pb-1">
                    {visibleCards.slice(6, 12).map((item) => (
                      <PosterCard key={`movies-${item.id}`} item={item} onPress={handleSelect} />
                    ))}
                  </div>
                </div>
              </>
            )}

            {(query.trim().length >= 2 || discoveryActive) && (
              <>
                {viewMode === "grid" ? (
                  <div className="grid grid-cols-3 gap-x-3 gap-y-6 pb-3">
                    {visibleCards.map((item) => (
                      <PosterCard key={`${item.id}-${item.media_type}`} item={item} onPress={handleSelect} size="small" />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3 pb-3">
                    {visibleCards.map((item) => (
                      <TitleListCard key={`${item.id}-${item.media_type}`} item={item} onPress={handleSelect} />
                    ))}
                  </div>
                )}
              </>
            )}
          </>
        )}

        {loading && <div className="pb-10 text-center text-sm text-white/56">Searching...</div>}
      </div>

      <GlassModal open={showFilters} onClose={() => setShowFilters(false)} className="max-w-none rounded-t-[36px] border-t border-white/10 px-5 pb-8 pt-5 sm:max-w-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-[32px] font-semibold tracking-[-0.04em] text-white">Filters</h2>
              <div className="flex items-center gap-5">
                <GlassButton onClick={() => {
                  setSelectedGenres([])
                  setSelectedContentType("Movies")
                  setSelectedYear(YEARS[0])
                  setSortBy("popularity.desc")
                  setRatingRange([2, 10])
                  setOnlyUnviewed(false)
                  setFavoritesOnly(false)
                  setRecent(false)
                  setSelectedProvider(null)
                }} variant="ghost" className="px-4 py-2 text-[15px]">
                  Clear all
                </GlassButton>
                <GlassIconButton onClick={() => setShowFilters(false)} size="sm" className="h-10 w-10 text-white/82">
                  <X className="h-6 w-6" />
                </GlassIconButton>
              </div>
            </div>

            <div className="space-y-8">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-[17px] font-medium text-white">Content</h3>
                  <span className="text-[15px] text-white/38">View all</span>
                </div>
                <div className="scrollbar-none flex gap-3 overflow-x-auto pb-1">
                  {CONTENT_TYPES.map((type) => (
                    <FilterChip key={type} label={type} active={selectedContentType === type} onClick={() => setSelectedContentType(type)} />
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-[17px] font-medium text-white">Genres</h3>
                  <span className="text-[15px] text-white/38">Expand</span>
                </div>
                <div className="flex flex-wrap gap-3">
                  {GENRES.map((genre) => (
                    <FilterChip key={genre} label={genre} active={selectedGenres.includes(genre)} onClick={() => setSelectedGenres((current) => current.includes(genre) ? current.filter((item) => item !== genre) : [...current, genre])} />
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-[17px] font-medium text-white">Sort by</h3>
                <GlassButton onClick={() => setSortBy(sortBy === "popularity.desc" ? "vote_average.desc" : "popularity.desc")} className="w-full justify-between rounded-[24px] px-5 py-5 text-left text-[18px] text-white">
                  <span>{sortBy === "popularity.desc" ? "Popularity" : "Rating"}</span>
                  <ChevronDown className="h-5 w-5 text-white/48" />
                </GlassButton>
              </div>

              <div>
                <h3 className="mb-3 text-[17px] font-medium text-white">Year</h3>
                <GlassButton onClick={() => setSelectedYear((current) => YEARS[(YEARS.indexOf(current) + 1) % YEARS.length])} className="w-full justify-between rounded-[24px] px-5 py-5 text-left text-[18px] text-white">
                  <span>{selectedYear}</span>
                  <ChevronDown className="h-5 w-5 text-white/48" />
                </GlassButton>
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-[17px] font-medium text-white">Rating</h3>
                  <span className="text-[15px] text-white/54">from {ratingRange[0]} to {ratingRange[1]}</span>
                </div>
                <div className="px-2">
                  <input type="range" min="0" max="10" step="0.5" value={ratingRange[0]} onChange={(event) => setRatingRange(([_, max]) => [Math.min(Number(event.target.value), max), max])} className="glass-slider w-full" />
                  <input type="range" min="0" max="10" step="0.5" value={ratingRange[1]} onChange={(event) => setRatingRange(([min]) => [min, Math.max(Number(event.target.value), min)])} className="glass-slider mt-4 w-full" />
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-white/10 pt-5">
                <span className="text-[18px] text-white">Favorites only</span>
                <GlassButton onClick={() => setFavoritesOnly((value) => !value)} variant={favoritesOnly ? "primary" : "ghost"} className="min-w-[90px] justify-center px-4 py-2.5">{favoritesOnly ? "On" : "Off"}</GlassButton>
              </div>

              <div className="flex items-center justify-between border-t border-white/10 pt-5">
                <span className="text-[18px] text-white">Only unviewed</span>
                <GlassButton onClick={() => setOnlyUnviewed((value) => !value)} variant={onlyUnviewed ? "primary" : "ghost"} className="min-w-[90px] justify-center px-4 py-2.5">{onlyUnviewed ? "On" : "Off"}</GlassButton>
              </div>

              <GlassButton
                onClick={() => {
                  setShowFilters(false)
                  if (query.trim()) {
                    void runSearch(query)
                  } else if (selectedGenres[0]) {
                    discoverMovies({ with_genres: String(GENRE_NAME_TO_ID[selectedGenres[0]]) })
                      .then((data) => setResults(applyClientFilters(data.results)))
                      .catch(() => {})
                  }
                }}
                variant="primary"
                className="w-full justify-center rounded-[24px] px-6 py-5 text-[18px]"
              >
                Show {visibleCards.length || visibleFavoriteTitles.length || visibleFavoriteChannels.length || 0} results
              </GlassButton>
            </div>
      </GlassModal>
    </div>
  )
}
