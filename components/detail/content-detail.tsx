"use client"

import { useEffect, useState, useCallback, useMemo } from "react"
import { usePlayerStore } from "@/store/use-player-store"
import {
  getMovieDetails,
  getTVDetails,
  tmdbImg,
  getDirector,
  getRuntime,
  getTrailerKey,
  getTVSeasonDetails,
  genreTagClass,
  searchYouTubeTrailer,
  getMovieSimilar,
  getTVSimilar,
  type TMDBDetail,
  type TMDBMovie,
  type TVSeasonDetail,
} from "@/lib/tmdb"
import { createWatchItem } from "@/lib/streaming"
import { Skeleton } from "@/components/ui/skeleton"
import Image from "next/image"
import { motion } from "framer-motion"
import {
  ArrowLeft,
  Play,
  Star,
  Loader2,
  ExternalLink,
  Heart,
  Users,
} from "lucide-react"
import { isFavorite, toggleFavorite } from "@/lib/user-data"
import { PosterCard } from "@/components/home/poster-card"
import {
  GlassButton,
  GlassIconButton,
  GlassSectionHeader,
  GlassTab,
} from "@/components/ui/liquid-glass"

const SOURCE_BRANDS: Array<{ match: RegExp; label: string; logo: string }> = [
  { match: /netflix/i, label: "Netflix", logo: "/images/providers/netflix.svg" },
  { match: /disney/i, label: "Disney+", logo: "/images/providers/disney-plus.svg" },
  { match: /hbo|max/i, label: "Max", logo: "/images/providers/hbo-max.svg" },
  { match: /prime|amazon/i, label: "Prime Video", logo: "/images/providers/prime-video.svg" },
  { match: /paramount/i, label: "Paramount+", logo: "/images/providers/paramount-plus.svg" },
  { match: /hulu/i, label: "Hulu", logo: "/images/providers/hulu.svg" },
  { match: /bbc/i, label: "BBC iPlayer", logo: "/images/providers/bbc-iplayer.svg" },
  { match: /apple/i, label: "Apple TV+", logo: "/images/providers/apple-tv-plus.svg" },
  { match: /youtube/i, label: "YouTube TV", logo: "/images/providers/youtube-tv.svg" },
]

function getSourceBrand(detail: TMDBDetail | null) {
  const names = [
    ...(detail?.networks?.map((network) => network.name) || []),
    ...(detail?.production_companies?.map((company) => company.name) || []),
  ]

  return SOURCE_BRANDS.find((brand) => names.some((name) => brand.match.test(name))) || null
}

function DetailSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-5 px-5 pb-28 pt-5 animate-pulse">
      <Skeleton className="relative w-full aspect-[16/10] rounded-[36px]" />
      <div className="relative z-10">
        <div className="flex gap-4">
          <Skeleton className="shrink-0 w-[120px] aspect-[2/3] rounded-[26px]" />
          <div className="flex flex-col justify-end flex-1">
            <Skeleton className="h-8 w-3/4 rounded-lg mb-2" />
            <Skeleton className="h-4 w-1/2 rounded-lg mb-4" />
            <Skeleton className="h-4 w-1/4 rounded-lg" />
          </div>
        </div>
        <div className="flex gap-3 mt-5">
          <Skeleton className="flex-1 h-12 rounded-full" />
          <Skeleton className="w-12 h-12 rounded-full" />
          <Skeleton className="w-12 h-12 rounded-full" />
        </div>
        <div className="flex gap-3 mt-6">
          <Skeleton className="flex-1 h-24 rounded-xl" />
        </div>
        <div className="mt-6">
          <Skeleton className="h-4 w-20 rounded-lg mb-3" />
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-6 w-16 rounded-lg" />
            <Skeleton className="h-6 w-20 rounded-lg" />
            <Skeleton className="h-6 w-14 rounded-lg" />
          </div>
        </div>
        <div className="mt-6">
          <Skeleton className="h-4 w-16 rounded-lg mb-3" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      </div>
    </div>
  )
}

export function ContentDetail() {
  const { selectedContent, goBack, playStreaming, playTrailer, setSelectedContent } = usePlayerStore()
  const [detail, setDetail] = useState<TMDBDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeSeason, setActiveSeason] = useState(1)
  const [trailerLoading, setTrailerLoading] = useState(false)
  const [isFav, setIsFav] = useState(false)
  const [similar, setSimilar] = useState<TMDBMovie[]>([])
  const [showWatchParty, setShowWatchParty] = useState(false)
  const [seasonDetail, setSeasonDetail] = useState<TVSeasonDetail | null>(null)
  const [seasonLoading, setSeasonLoading] = useState(false)
  const [animeVariant, setAnimeVariant] = useState<"sub" | "dub">("sub")
  const [heroTrailerId, setHeroTrailerId] = useState<string | null>(null)

  const isAnime = selectedContent?.media_type === "anime"
  const isTV = !isAnime && (selectedContent?.media_type === "tv" || !!selectedContent?.first_air_date)
  const isTvMode = typeof window !== "undefined" ? window.innerWidth >= 1024 : false
  const currentTitle = detail?.title || detail?.name || selectedContent?.title || selectedContent?.name || ""

  const handleTrailerClick = async () => {
    if (trailerKey) {
      playTrailer(trailerKey, title)
    } else {
      setTrailerLoading(true)
      const videoId = await searchYouTubeTrailer(title, isTV)
      setTrailerLoading(false)
      if (videoId) playTrailer(videoId, title)
    }
  }

  const handlePlayClick = useCallback(() => {
    if (!selectedContent) return
    const mediaType = isAnime ? (selectedContent.first_air_date ? "tv" : "movie") : isTV ? "tv" : "movie"
    const itemTitle = detail?.title || detail?.name || selectedContent.title || selectedContent.name || ""
    const itemPoster = tmdbImg(selectedContent.poster_path || detail?.poster_path, "w342")
    const itemBackdrop = tmdbImg(selectedContent.backdrop_path || detail?.backdrop_path, "w1280")
    const watchItem = createWatchItem(
      selectedContent.id,
      mediaType,
      itemTitle,
      itemPoster,
      itemBackdrop,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
    )
    playStreaming(watchItem)
  }, [detail, isAnime, isTV, playStreaming, selectedContent])

  const handleEpisodePlay = useCallback(
    (episodeNumber: number) => {
      if (!selectedContent) return

      const episodes = seasonDetail?.episodes || []
      const itemTitle = detail?.title || detail?.name || selectedContent.title || selectedContent.name || ""
      const itemPoster = tmdbImg(selectedContent.poster_path || detail?.poster_path, "w342")
      const itemBackdrop = tmdbImg(selectedContent.backdrop_path || detail?.backdrop_path, "w1280")
      const currentEpisode = episodes.find((episode) => episode.episode_number === episodeNumber)
      const queue = episodes
        .filter((episode) => episode.episode_number > episodeNumber)
        .map((episode) =>
          createWatchItem(
            selectedContent.id,
            "tv",
            `${itemTitle} - ${episode.name}`,
            itemPoster,
            itemBackdrop,
            activeSeason,
            episode.episode_number,
            episode.name,
          ),
        )

      playStreaming(
        createWatchItem(
          selectedContent.id,
          "tv",
          `${itemTitle} - ${currentEpisode?.name || `Episode ${episodeNumber}`}`,
          itemPoster,
          itemBackdrop,
          activeSeason,
          episodeNumber,
          currentEpisode?.name,
          queue,
        ),
      )
    },
    [activeSeason, detail, playStreaming, seasonDetail?.episodes, selectedContent],
  )

  const handleFavoriteToggle = async () => {
    if (!selectedContent) return
    const result = await toggleFavorite(selectedContent.id, isTV ? "tv" : "movie")
    setIsFav(result)
  }

  const handleWatchPartyClick = () => {
    setShowWatchParty(true)
  }

  useEffect(() => {
    if (!selectedContent) return
    if (isAnime) {
      setDetail(null)
      setSimilar([])
      setLoading(false)
      void isFavorite(selectedContent.id, "movie").then((fav) => setIsFav(fav)).catch(() => {})
      return
    }

    setLoading(true)
    const fetchDetail = isTV ? getTVDetails : getMovieDetails
    fetchDetail(selectedContent.id)
      .then((d) => setDetail(d))
      .then(async () => {
        const fav = await isFavorite(selectedContent.id, isTV ? "tv" : "movie")
        setIsFav(fav)
      })
      .then(async () => {
        const sim = isTV ? await getTVSimilar(selectedContent.id) : await getMovieSimilar(selectedContent.id)
        setSimilar(sim.slice(0, 10))
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [isAnime, selectedContent, isTV])

  useEffect(() => {
    if (!selectedContent || !isTV || isAnime) return

    let active = true
    setSeasonLoading(true)

    getTVSeasonDetails(selectedContent.id, activeSeason)
      .then((data) => {
        if (!active) return
        setSeasonDetail(data)
      })
      .catch(() => {
        if (!active) return
        setSeasonDetail(null)
      })
      .finally(() => {
        if (active) setSeasonLoading(false)
      })

    return () => {
      active = false
    }
  }, [activeSeason, isAnime, isTV, selectedContent])

  useEffect(() => {
    setHeroTrailerId(null)
    if (!selectedContent || isAnime || !isTvMode) return

    let active = true
    const timer = window.setTimeout(async () => {
      const key = detail ? getTrailerKey(detail) : null
      if (key) {
        if (active) setHeroTrailerId(key)
        return
      }

      const videoId = await searchYouTubeTrailer(currentTitle, isTV)
      if (active) setHeroTrailerId(videoId)
    }, 5000)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [currentTitle, detail, isAnime, isTV, isTvMode, selectedContent])

  if (!selectedContent) return null

  const title = currentTitle
  const backdrop = tmdbImg(selectedContent.backdrop_path || detail?.backdrop_path, "w1280")
  const poster = tmdbImg(selectedContent.poster_path || detail?.poster_path, "w342")
  const genres = detail?.genres || []
  const runtime = detail ? getRuntime(detail) : ""
  const director = detail ? getDirector(detail) : ""
  const rating = detail?.vote_average || selectedContent.vote_average || 0
  const releaseDate = detail?.release_date || detail?.first_air_date || selectedContent.release_date || selectedContent.first_air_date || ""
  const cast = detail?.credits?.cast?.slice(0, 10) || []
  const seasons = detail?.seasons?.filter((s) => s.season_number > 0) || []
  const trailerKey = detail ? getTrailerKey(detail) : null
  const episodes = useMemo(() => seasonDetail?.episodes || [], [seasonDetail])
  const sourceBrand = getSourceBrand(detail)

  return (
    <div className="flex flex-1 flex-col pb-28 overflow-y-auto">
      <div className="relative w-full aspect-[16/10] overflow-hidden">
        {backdrop && <Image src={backdrop} alt={title} fill className="object-cover" sizes="100vw" priority unoptimized />}
        {heroTrailerId && isTvMode && (
          <iframe
            src={`https://www.youtube.com/embed/${heroTrailerId}?autoplay=1&mute=1&loop=1&playlist=${heroTrailerId}&controls=0&modestbranding=1&playsinline=1&rel=0`}
            className="absolute inset-0 h-full w-full scale-[1.08] border-0"
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-transparent to-transparent" />

        <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-5 pt-5 safe-area-top">
          <GlassIconButton onClick={goBack} size="sm" aria-label="Go back">
            <ArrowLeft className="h-5 w-5 text-foreground" />
          </GlassIconButton>
            <span className="text-sm font-medium text-foreground/70 tracking-wide">
              {isAnime ? "Anime" : isTV ? "Series" : "Movie"}
            </span>
          <div className="w-10" />
        </div>
      </div>

      <div className="relative z-10 -mt-24 px-5">
        <div className="flex gap-4">
          <div className="shrink-0 w-[120px] aspect-[2/3] overflow-hidden rounded-xl shadow-2xl shadow-black/40">
            {poster ? (
              <Image src={poster} alt={title} width={120} height={180} className="w-full h-full object-cover" unoptimized />
            ) : (
              <div className="w-full h-full bg-card flex items-center justify-center">
                <span className="text-xs text-foreground/20">{title}</span>
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-end pb-1">
            <div className="mb-3 flex flex-wrap gap-2">
              {genres.slice(0, 3).map((g) => (
                <span key={g.id} className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border ${genreTagClass(g.name)}`}>
                  {g.name}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold text-foreground leading-tight text-balance sm:text-4xl">{title}</h1>
              {sourceBrand && (
                <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-2 text-xs font-semibold text-white/86">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={sourceBrand.logo} alt={sourceBrand.label} className="h-3.5 w-3.5 object-contain" />
                  {sourceBrand.label}
                </span>
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-white/62 sm:text-sm">
              {runtime && <span>{runtime}</span>}
              {releaseDate && <span>{releaseDate}</span>}
              <span className="flex items-center gap-1 text-amber-200"><Star className="h-4 w-4 fill-amber-200 text-amber-200" /> {rating.toFixed(1)}</span>
              {director && <span>Dir. {director}</span>}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <GlassButton onClick={handlePlayClick} variant="primary" className="min-w-[160px] justify-center">
            <Play className="w-4 h-4 fill-white text-white" />
            Play Now
          </GlassButton>
          {isAnime && (
            <div className="flex items-center gap-2 rounded-full bg-white/[0.04] p-1">
              <GlassTab active={animeVariant === "sub"} onClick={() => setAnimeVariant("sub")}>Sub</GlassTab>
              <GlassTab active={animeVariant === "dub"} onClick={() => setAnimeVariant("dub")}>Dub</GlassTab>
            </div>
          )}
          <GlassIconButton onClick={handleFavoriteToggle} aria-label={isFav ? "Remove favorite" : "Add favorite"}>
            {isFav ? <Heart className="w-4 h-4 text-red-400 fill-red-400" /> : <Heart className="w-4 h-4 text-foreground/70" />}
          </GlassIconButton>
          <GlassIconButton onClick={handleWatchPartyClick} aria-label="Watch party">
            <Users className="w-4 h-4 text-foreground/70" />
          </GlassIconButton>
          {(trailerKey || !loading) && (
            <GlassButton onClick={handleTrailerClick} disabled={trailerLoading} variant="ghost">
              {trailerLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ExternalLink className="w-4 h-4" />}
              Trailer
            </GlassButton>
          )}
        </div>

        {detail?.overview && <p className="mt-5 max-w-2xl text-sm leading-6 text-white/56">{detail.overview}</p>}

        <div className="mt-6 rounded-xl overflow-hidden bg-white/[0.04] divide-x divide-white/[0.06] flex items-stretch">
          <div className="flex-1 flex flex-col items-center justify-center py-3 px-2">
            <span className="text-[10px] text-foreground/30 uppercase tracking-wider font-medium">Release Date</span>
            <span className="mt-2 block text-sm font-semibold text-foreground/80">{releaseDate || "N/A"}</span>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center py-3 px-2">
            <span className="text-[10px] text-foreground/30 uppercase tracking-wider font-medium">Director</span>
            <span className="mt-2 block truncate text-sm font-semibold text-foreground/80">{director || "N/A"}</span>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center py-3 px-2">
            <span className="text-[10px] text-foreground/30 uppercase tracking-wider font-medium">Rating</span>
            <span className="mt-2 flex items-center justify-center gap-1 text-sm font-semibold text-foreground/80">
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              {rating.toFixed(1)}
            </span>
          </div>
        </div>

      </div>

      <div className="relative z-10 px-5 pt-6">
        {/* Cast */}
        {cast.length > 0 && (
          <div className="mt-6">
            <GlassSectionHeader title="On Cast" subtitle="TMDB Credits" className="mb-3" />
            <div className="scrollbar-none flex gap-3 overflow-x-auto pb-2">
              {cast.map((c) => (
                <div key={c.id} className="w-[120px] shrink-0 rounded-[24px] bg-black/20 p-3">
                  <div className="relative mx-auto h-20 w-20 overflow-hidden rounded-full border border-white/10 bg-white/6">
                    {c.profile_path ? (
                      <Image src={tmdbImg(c.profile_path, "w185") || ""} alt={c.name} fill className="object-cover" unoptimized />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[11px] text-white/28">No Photo</div>
                    )}
                  </div>
                  <div className="mt-3 text-center">
                    <div className="line-clamp-2 text-sm font-semibold text-white">{c.name}</div>
                    <div className="mt-1 line-clamp-2 text-[11px] leading-4 text-white/44">{c.character || "Cast"}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Plot */}
        {detail?.overview && (
          <div className="mt-6">
            <GlassSectionHeader title="Plot" subtitle="Storyline" className="mb-2" />
            <div className="rounded-[24px] bg-black/18 p-5 text-sm leading-relaxed text-foreground/60">{detail.overview}</div>
          </div>
        )}

        {/* Seasons */}
        {isTV && seasons.length > 0 && (
          <div className="mt-6">
            <div className="flex gap-2 overflow-x-auto scrollbar-none pb-3">
              {seasons.map((s) => (
                <GlassTab
                  key={s.season_number}
                  onClick={() => setActiveSeason(s.season_number)}
                  active={activeSeason === s.season_number}
                  className="shrink-0 px-4 py-2"
                >
                  Season {s.season_number}
                </GlassTab>
              ))}
            </div>

            <div className="rounded-[24px] bg-black/20 p-4">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] uppercase tracking-[0.24em] text-white/38">Netflix-style reveal</div>
                  <div className="mt-1 text-lg font-semibold text-white">{seasonDetail?.name || `Season ${activeSeason}`}</div>
                </div>
                <div className="text-xs text-white/42">{episodes.length} episodes</div>
              </div>

              {seasonLoading ? (
                <div className="flex items-center gap-2 text-sm text-white/54">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading episodes
                </div>
              ) : (
                <div className="space-y-3">
                  {episodes.map((episode) => {
                    const still = tmdbImg(episode.still_path, "w500")
                    const runtimeText = episode.runtime ? `${episode.runtime} min` : detail?.episode_run_time?.[0] ? `${detail.episode_run_time[0]} min` : "Runtime N/A"

                    return (
                      <motion.button
                        key={episode.id}
                        onClick={() => handleEpisodePlay(episode.episode_number)}
                        whileHover={{ y: -2, scale: 1.005 }}
                        whileTap={{ scale: 0.99 }}
                        className="flex w-full gap-3 rounded-[20px] bg-white/[0.04] p-3 text-left"
                      >
                        <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-[18px] bg-white/6">
                          {still ? (
                            <Image src={still} alt={episode.name} fill className="object-cover" unoptimized />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-xs text-white/28">Episode {episode.episode_number}</div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="text-[11px] uppercase tracking-[0.22em] text-white/36">Episode {episode.episode_number}</div>
                              <div className="mt-1 text-sm font-semibold text-white">{episode.name}</div>
                            </div>
                            <div className="text-[11px] uppercase tracking-[0.18em] text-white/44">{runtimeText}</div>
                          </div>
                          <p className="mt-2 line-clamp-2 text-xs leading-5 text-white/52">{episode.overview || "Play this episode and queue the remaining episodes automatically."}</p>
                        </div>
                      </motion.button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}
        
        {similar.length > 0 && (
          <div className="mt-6">
            <GlassSectionHeader title="More Like This" subtitle="Recommendations" className="mb-3" />
            <div className="flex gap-3 overflow-x-auto scrollbar-none pb-2">
              {similar.map((item) => (
                <PosterCard key={item.id} item={item} size="small" onPress={(i) => setSelectedContent(i)} />
              ))}
            </div>
          </div>
        )}
      </div>

      {loading && <DetailSkeleton />}
    </div>
  )
}
