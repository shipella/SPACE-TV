"use client"

import { useState, useCallback, useEffect, useRef, useMemo } from "react"
import {
  searchMulti,
  discoverMovies,
  discoverTV,
  getTrending,
  genreTagClass,
  GENRE_MAP,
  type TMDBMovie,
  type TMDBSearchResult,
} from "@/lib/tmdb"
import { PosterCard } from "@/components/home/poster-card"
import { usePlayerStore } from "@/store/use-player-store"
import {
  ArrowLeft,
  Search,
  Loader2,
  SlidersHorizontal,
  X,
  ChevronDown,
  Star,
} from "lucide-react"

interface SearchScreenProps {
  onBack: () => void
}

const CONTENT_TYPES = ["Movies", "Series", "TV shows", "Sports"] as const
const GENRE_LIST = [
  "Action", "Adventure", "Comedy", "Crime", "Drama", "Fantasy",
  "Horror", "Romance", "Sci-Fi", "Thriller", "Animation", "Documentary",
  "Family", "Mystery", "War", "Western", "Music", "History",
]
const SORT_OPTIONS = [
  { label: "Popularity", value: "popularity.desc" },
  { label: "Rating", value: "vote_average.desc" },
  { label: "Release Date", value: "release_date.desc" },
  { label: "Title", value: "original_title.asc" },
]
const YEAR_RANGES = [
  { label: "All Years", min: 1900, max: 2026 },
  { label: "2024 - 2026", min: 2024, max: 2026 },
  { label: "2022 - 2025", min: 2022, max: 2025 },
  { label: "2020 - 2023", min: 2020, max: 2023 },
  { label: "2015 - 2020", min: 2015, max: 2020 },
  { label: "2010 - 2015", min: 2010, max: 2015 },
  { label: "Before 2010", min: 1900, max: 2010 },
]

// Map genre name -> TMDB genre ID
const GENRE_NAME_TO_ID: Record<string, number> = {
  "Action": 28, "Adventure": 12, "Animation": 16, "Comedy": 35,
  "Crime": 80, "Documentary": 99, "Drama": 18, "Family": 10751,
  "Fantasy": 14, "History": 36, "Horror": 27, "Music": 10402,
  "Mystery": 9648, "Romance": 10749, "Sci-Fi": 878,
  "Thriller": 53, "War": 10752, "Western": 37,
}

const QUICK_FILTERS = ["All", "Adventure", "Comedy", "Fantasy", "Action", "Drama", "Sci-Fi"]

export function SearchScreen({ onBack }: SearchScreenProps) {
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<TMDBMovie[]>([])
  const [totalResults, setTotalResults] = useState(0)
  const [loading, setLoading] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [activeQuickFilter, setActiveQuickFilter] = useState("All")
  const [trendingItems, setTrendingItems] = useState<TMDBMovie[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Filter state
  const [selectedContentTypes, setSelectedContentTypes] = useState<string[]>([])
  const [selectedGenres, setSelectedGenres] = useState<string[]>([])
  const [sortBy, setSortBy] = useState("popularity.desc")
  const [yearRange, setYearRange] = useState(YEAR_RANGES[0])
  const [ratingMin, setRatingMin] = useState(0)
  const [ratingMax, setRatingMax] = useState(10)
  const [onlyUnviewed, setOnlyUnviewed] = useState(false)
  const [showSortDropdown, setShowSortDropdown] = useState(false)
  const [showYearDropdown, setShowYearDropdown] = useState(false)
  const [genresExpanded, setGenresExpanded] = useState(false)

  const { setSelectedContent, navigateTo } = usePlayerStore()

  // Load trending on mount for default display
  useEffect(() => {
    getTrending("all", "week")
      .then((items) => setTrendingItems(items))
      .catch(() => {})
    inputRef.current?.focus()
  }, [])

  const doSearch = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setResults([])
      setTotalResults(0)
      return
    }
    setLoading(true)
    try {
      const data = await searchMulti(q.trim())
      const filtered = data.results.filter(
        (r) => r.media_type === "movie" || r.media_type === "tv"
      )
      setResults(filtered)
      setTotalResults(data.total_results)
    } catch {
      setResults([])
    } finally {
      setLoading(false)
    }
  }, [])

  const handleChange = (val: string) => {
    setQuery(val)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => doSearch(val), 400)
  }

  const handleSelect = (item: TMDBMovie) => {
    setSelectedContent(item)
    navigateTo("detail")
  }

  const handleQuickFilter = async (filter: string) => {
    setActiveQuickFilter(filter)
    if (filter === "All") {
      if (query.length >= 2) {
        doSearch(query)
      } else {
        setResults(trendingItems)
        setTotalResults(trendingItems.length)
      }
      return
    }
    setLoading(true)
    try {
      const genreId = GENRE_NAME_TO_ID[filter]
      if (genreId) {
        const data = await discoverMovies({ with_genres: String(genreId), sort_by: "popularity.desc" })
        setResults(data.results)
        setTotalResults(data.total_results)
      }
    } catch {
      setResults([])
    } finally {
      setLoading(false)
    }
  }

  const applyFilters = async () => {
    setShowFilters(false)
    setLoading(true)
    try {
      const params: Record<string, string> = { sort_by: sortBy }
      if (selectedGenres.length > 0) {
        const ids = selectedGenres.map(g => GENRE_NAME_TO_ID[g]).filter(Boolean).join(",")
        if (ids) params.with_genres = ids
      }
      if (yearRange.min > 1900) {
        params["primary_release_date.gte"] = `${yearRange.min}-01-01`
      }
      if (yearRange.max < 2026) {
        params["primary_release_date.lte"] = `${yearRange.max}-12-31`
      }
      if (ratingMin > 0) params["vote_average.gte"] = String(ratingMin)
      if (ratingMax < 10) params["vote_average.lte"] = String(ratingMax)

      const isTV = selectedContentTypes.includes("Series") || selectedContentTypes.includes("TV shows")
      const isMovie = selectedContentTypes.includes("Movies") || selectedContentTypes.length === 0

      let allResults: TMDBMovie[] = []
      let total = 0

      if (isMovie) {
        const movieData = await discoverMovies(params)
        allResults = [...allResults, ...movieData.results]
        total += movieData.total_results
      }
      if (isTV) {
        const tvParams = { ...params }
        delete tvParams["primary_release_date.gte"]
        delete tvParams["primary_release_date.lte"]
        if (yearRange.min > 1900) tvParams["first_air_date.gte"] = `${yearRange.min}-01-01`
        if (yearRange.max < 2026) tvParams["first_air_date.lte"] = `${yearRange.max}-12-31`
        const tvData = await discoverTV(tvParams)
        allResults = [...allResults, ...tvData.results]
        total += tvData.total_results
      }

      setResults(allResults)
      setTotalResults(total)
    } catch {
      setResults([])
    } finally {
      setLoading(false)
    }
  }

  const clearAllFilters = () => {
    setSelectedContentTypes([])
    setSelectedGenres([])
    setSortBy("popularity.desc")
    setYearRange(YEAR_RANGES[0])
    setRatingMin(0)
    setRatingMax(10)
    setOnlyUnviewed(false)
  }

  const toggleContentType = (type: string) => {
    setSelectedContentTypes(prev =>
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    )
  }

  const toggleGenre = (genre: string) => {
    setSelectedGenres(prev =>
      prev.includes(genre) ? prev.filter(g => g !== genre) : [...prev, genre]
    )
  }

  const displayGenres = genresExpanded ? GENRE_LIST : GENRE_LIST.slice(0, 8)
  const displayResults = results.length > 0 ? results : (query.length < 2 ? trendingItems : [])

  return (
    <div className="flex flex-1 flex-col pb-28">
      {/* Header */}
      <div className="sticky top-0 z-30 px-5 pt-4 pb-3 safe-area-top" style={{
        background: "linear-gradient(to bottom, var(--background) 80%, transparent 100%)"
      }}>
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex h-10 w-10 items-center justify-center rounded-xl glass shrink-0"
            aria-label="Go back"
          >
            <ArrowLeft className="h-5 w-5 text-foreground/60" />
          </button>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground/25" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => handleChange(e.target.value)}
              placeholder="Movies, series, shows..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/[0.05] border border-white/[0.08] text-foreground text-sm placeholder:text-foreground/25 focus:outline-none focus:border-primary/30 transition-colors"
            />
          </div>
          <button
            onClick={() => setShowFilters(true)}
            className="flex h-10 w-10 items-center justify-center rounded-xl glass shrink-0"
            aria-label="Open filters"
          >
            <SlidersHorizontal className="h-4 w-4 text-foreground/50" />
          </button>
        </div>

        {/* Quick genre filter chips */}
        <div className="flex gap-2 overflow-x-auto scrollbar-none pt-3 pb-1">
          {QUICK_FILTERS.map((filter) => (
            <button
              key={filter}
              onClick={() => handleQuickFilter(filter)}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-medium border transition-all ${
                activeQuickFilter === filter
                  ? "bg-foreground text-background border-foreground"
                  : "glass text-foreground/50 hover:text-foreground/70"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      <div className="flex-1 px-5 pt-2">
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-primary/40" />
          </div>
        )}

        {!loading && displayResults.length > 0 && (
          <div className="grid grid-cols-3 gap-3">
            {displayResults.map((item) => (
              <PosterCard key={`${item.id}-${item.media_type}`} item={item} size="medium" onPress={handleSelect} />
            ))}
          </div>
        )}

        {!loading && query.length >= 2 && results.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 gap-2">
            <Search className="h-8 w-8 text-foreground/10" />
            <p className="text-sm text-foreground/25">No results found</p>
          </div>
        )}
      </div>

      {/* Advanced Filters Panel */}
      {showFilters && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowFilters(false)} />
          <div
            className="relative z-10 w-full max-w-lg bg-card/95 backdrop-blur-2xl border-t border-white/[0.08] rounded-t-3xl max-h-[85vh] overflow-y-auto animate-slide-up"
          >
            {/* Filter header */}
            <div className="flex items-center justify-between px-6 pt-6 pb-4 sticky top-0 bg-card/95 backdrop-blur-2xl z-10">
              <h2 className="text-lg font-bold text-foreground">Filters</h2>
              <div className="flex items-center gap-4">
                <button onClick={clearAllFilters} className="text-xs text-foreground/40 hover:text-foreground/60 font-medium">
                  Clear all
                </button>
                <button onClick={() => setShowFilters(false)} className="flex h-8 w-8 items-center justify-center rounded-full glass">
                  <X className="h-4 w-4 text-foreground/60" />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-6 px-6 pb-8">
              {/* Content type */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-semibold text-foreground/80">Content</h4>
                  <span className="text-[11px] text-foreground/30">View all</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {CONTENT_TYPES.map((type) => (
                    <button
                      key={type}
                      onClick={() => toggleContentType(type)}
                      className={`px-4 py-2 rounded-xl text-xs font-medium border transition-all ${
                        selectedContentTypes.includes(type)
                          ? "bg-foreground text-background border-foreground"
                          : "glass text-foreground/50"
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Genres */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-semibold text-foreground/80">Genres</h4>
                  <button
                    onClick={() => setGenresExpanded(!genresExpanded)}
                    className="text-[11px] text-foreground/30 hover:text-foreground/50"
                  >
                    {genresExpanded ? "Collapse" : "Expand"}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {displayGenres.map((genre) => (
                    <button
                      key={genre}
                      onClick={() => toggleGenre(genre)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-all ${
                        selectedGenres.includes(genre)
                          ? `${genreTagClass(genre)} border`
                          : "glass text-foreground/50"
                      }`}
                    >
                      {genre}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sort by */}
              <div>
                <h4 className="text-sm font-semibold text-foreground/80 mb-3">Sort by</h4>
                <div className="relative">
                  <button
                    onClick={() => setShowSortDropdown(!showSortDropdown)}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl glass text-sm text-foreground/70"
                  >
                    {SORT_OPTIONS.find(o => o.value === sortBy)?.label || "Popularity"}
                    <ChevronDown className={`w-4 h-4 text-foreground/30 transition-transform ${showSortDropdown ? "rotate-180" : ""}`} />
                  </button>
                  {showSortDropdown && (
                    <div className="absolute top-full left-0 right-0 mt-1 rounded-xl glass-heavy overflow-hidden z-20">
                      {SORT_OPTIONS.map((option) => (
                        <button
                          key={option.value}
                          onClick={() => { setSortBy(option.value); setShowSortDropdown(false) }}
                          className={`w-full px-4 py-3 text-left text-sm transition-colors ${
                            sortBy === option.value ? "bg-white/[0.08] text-foreground" : "text-foreground/50 hover:bg-white/[0.04]"
                          }`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Year */}
              <div>
                <h4 className="text-sm font-semibold text-foreground/80 mb-3">Year</h4>
                <div className="relative">
                  <button
                    onClick={() => setShowYearDropdown(!showYearDropdown)}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl glass text-sm text-foreground/70"
                  >
                    {yearRange.label}
                    <ChevronDown className={`w-4 h-4 text-foreground/30 transition-transform ${showYearDropdown ? "rotate-180" : ""}`} />
                  </button>
                  {showYearDropdown && (
                    <div className="absolute top-full left-0 right-0 mt-1 rounded-xl glass-heavy overflow-hidden z-20 max-h-48 overflow-y-auto">
                      {YEAR_RANGES.map((yr) => (
                        <button
                          key={yr.label}
                          onClick={() => { setYearRange(yr); setShowYearDropdown(false) }}
                          className={`w-full px-4 py-3 text-left text-sm transition-colors ${
                            yearRange.label === yr.label ? "bg-white/[0.08] text-foreground" : "text-foreground/50 hover:bg-white/[0.04]"
                          }`}
                        >
                          {yr.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Rating */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-semibold text-foreground/80">Rating</h4>
                  <span className="text-xs text-foreground/40">from {ratingMin} to {ratingMax}</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1">
                    <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                    <span className="text-xs text-foreground/50">{ratingMin}</span>
                  </div>
                  <div className="flex-1 flex flex-col gap-3">
                    <input
                      type="range" min="0" max="10" step="0.5"
                      value={ratingMin}
                      onChange={(e) => setRatingMin(Math.min(Number(e.target.value), ratingMax))}
                      className="w-full h-1 appearance-none bg-transparent cursor-pointer"
                    />
                    <input
                      type="range" min="0" max="10" step="0.5"
                      value={ratingMax}
                      onChange={(e) => setRatingMax(Math.max(Number(e.target.value), ratingMin))}
                      className="w-full h-1 appearance-none bg-transparent cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                    <span className="text-xs text-foreground/50">{ratingMax}</span>
                  </div>
                </div>
              </div>

              {/* Only unviewed toggle */}
              <div className="flex items-center justify-between py-2">
                <span className="text-sm font-medium text-foreground/70">Only unviewed</span>
                <button
                  onClick={() => setOnlyUnviewed(!onlyUnviewed)}
                  className={`relative w-12 h-6 rounded-full transition-colors ${
                    onlyUnviewed ? "bg-primary/40" : "bg-white/[0.08]"
                  }`}
                >
                  <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
                    onlyUnviewed ? "translate-x-6" : "translate-x-0.5"
                  }`} />
                </button>
              </div>

              {/* Apply button */}
              <button
                onClick={applyFilters}
                className="w-full py-4 rounded-2xl bg-foreground text-background font-semibold text-sm active:scale-[0.97] transition-transform"
              >
                Show {totalResults > 0 ? `${totalResults} results` : "results"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
