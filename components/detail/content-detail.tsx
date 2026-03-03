"use client"

import { useEffect, useState, useCallback } from "react"
import { usePlayerStore } from "@/store/use-player-store"
import {
  getMovieDetails,
  getTVDetails,
  tmdbImg,
  getDirector,
  getRuntime,
  getTrailerKey,
  genreTagClass,
  searchYouTubeTrailer,
  getMovieSimilar,
  getTVSimilar,
  type TMDBDetail,
  type TMDBMovie,
} from "@/lib/tmdb"
import { YouTubePlayer } from "@/components/player/youtube-player"
import { createWatchItem } from "@/lib/streaming"
import Image from "next/image"
import {
  ArrowLeft,
  Play,
  Star,
  Loader2,
  ExternalLink,
  Cast,
  Heart,
  Plus,
  Check,
  Users,
} from "lucide-react"
import { isFavorite, toggleFavorite, addToFavorites, removeFromFavorites } from "@/lib/user-data"
import { PosterCard } from "@/components/home/poster-card"

export function ContentDetail() {
  const { selectedContent, goBack, playStreaming, setSelectedContent } = usePlayerStore()
  const [detail, setDetail] = useState<TMDBDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeSeason, setActiveSeason] = useState(1)
  const [showTrailer, setShowTrailer] = useState(false)
  const [trailerVideoId, setTrailerVideoId] = useState<string | null>(null)
  const [trailerLoading, setTrailerLoading] = useState(false)
  const [isFav, setIsFav] = useState(false)
  const [similar, setSimilar] = useState<TMDBMovie[]>([])
  const [showWatchParty, setShowWatchParty] = useState(false)

  const isTV = selectedContent?.media_type === "tv" || !!selectedContent?.first_air_date

  const handleTrailerClick = async () => {
    if (trailerKey) {
      setTrailerVideoId(trailerKey)
      setShowTrailer(true)
    } else {
      setTrailerLoading(true)
      const videoId = await searchYouTubeTrailer(title, isTV)
      setTrailerVideoId(videoId)
      setTrailerLoading(false)
      if (videoId) setShowTrailer(true)
    }
  }

  const handlePlayClick = useCallback(() => {
    if (!selectedContent) return
    const mediaType = isTV ? "tv" : "movie"
    const itemTitle = detail?.title || detail?.name || selectedContent.title || selectedContent.name || ""
    const itemPoster = tmdbImg(selectedContent.poster_path || detail?.poster_path, "w342")
    const itemBackdrop = tmdbImg(selectedContent.backdrop_path || detail?.backdrop_path, "w1280")
    const watchItem = createWatchItem(
      selectedContent.id,
      mediaType,
      itemTitle,
      itemPoster,
      itemBackdrop
    )
    playStreaming(watchItem)
  }, [selectedContent, detail, isTV, playStreaming])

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
  }, [selectedContent, isTV])

  if (!selectedContent) return null

  const title = detail?.title || detail?.name || selectedContent.title || selectedContent.name || ""
  const backdrop = tmdbImg(selectedContent.backdrop_path || detail?.backdrop_path, "w1280")
  const poster = tmdbImg(selectedContent.poster_path || detail?.poster_path, "w342")
  const genres = detail?.genres || []
  const runtime = detail ? getRuntime(detail) : ""
  const director = detail ? getDirector(detail) : ""
  const rating = detail?.vote_average || selectedContent.vote_average || 0
  const releaseDate = detail?.release_date || detail?.first_air_date || selectedContent.release_date || selectedContent.first_air_date || ""
  const cast = detail?.credits?.cast?.slice(0, 6) || []
  const seasons = detail?.seasons?.filter((s) => s.season_number > 0) || []
  const trailerKey = detail ? getTrailerKey(detail) : null

  return (
    <div className="flex flex-1 flex-col pb-28 overflow-y-auto">
      {/* Backdrop */}
      <div className="relative w-full aspect-[16/10] overflow-hidden">
        {backdrop && (
          <Image src={backdrop} alt={title} fill className="object-cover" sizes="100vw" priority unoptimized />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/80 via-transparent to-transparent" />

        <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-5 pt-4 safe-area-top z-10">
          <button
            onClick={goBack}
            className="flex h-10 w-10 items-center justify-center rounded-full glass"
            aria-label="Go back"
          >
            <ArrowLeft className="h-5 w-5 text-foreground" />
          </button>
          <span className="text-sm font-medium text-foreground/70 tracking-wide">
            {isTV ? "Series" : "Movie"}
          </span>
          <div className="w-10" />
        </div>
      </div>

      {/* Content overlay */}
      <div className="relative -mt-24 z-10 px-5">
        <div className="flex gap-4">
          {/* Poster */}
          <div className="shrink-0 w-[120px] aspect-[2/3] rounded-xl overflow-hidden border border-white/[0.1] shadow-2xl shadow-black/50">
            {poster ? (
              <Image src={poster} alt={title} width={120} height={180} className="w-full h-full object-cover" unoptimized />
            ) : (
              <div className="w-full h-full bg-card flex items-center justify-center">
                <span className="text-xs text-foreground/20">{title}</span>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex flex-col justify-end flex-1 min-w-0 pb-1">
            <h1 className="text-2xl font-bold text-foreground leading-tight text-balance">{title}</h1>
            {/* Genre tags with colors */}
            {genres.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {genres.slice(0, 3).map((g) => (
                  <span
                    key={g.id}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${genreTagClass(g.name)}`}
                  >
                    {g.name}
                  </span>
                ))}
              </div>
            )}
            {runtime && (
              <p className="text-xs text-primary/80 mt-2 font-medium">{runtime}</p>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3 mt-5">
          <button 
            onClick={handlePlayClick}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-full bg-primary/20 border border-primary/30 backdrop-blur-sm transition-all hover:bg-primary/30 active:scale-[0.97]"
          >
            <Play className="w-4 h-4 text-primary fill-primary" />
            <span className="text-sm font-semibold text-primary">Play</span>
          </button>
          <button 
            onClick={handleFavoriteToggle}
            className="flex items-center justify-center w-12 py-3.5 rounded-full glass-heavy transition-all hover:bg-white/[0.1] active:scale-[0.97]"
          >
            {isFav ? (
              <Heart className="w-4 h-4 text-red-500 fill-red-500" />
            ) : (
              <Heart className="w-4 h-4 text-foreground/50" />
            )}
          </button>
          <button 
            onClick={handleWatchPartyClick}
            className="flex items-center justify-center w-12 py-3.5 rounded-full glass-heavy transition-all hover:bg-white/[0.1] active:scale-[0.97]"
          >
            <Users className="w-4 h-4 text-foreground/50" />
          </button>
          {(trailerKey || !loading) && (
            <button
              onClick={handleTrailerClick}
              disabled={trailerLoading}
              className="flex items-center justify-center gap-2 px-4 py-3.5 rounded-full glass-heavy transition-all hover:bg-white/[0.1] active:scale-[0.97] disabled:opacity-50"
            >
              {trailerLoading ? (
                <Loader2 className="w-4 h-4 text-foreground/60 animate-spin" />
              ) : (
                <ExternalLink className="w-4 h-4 text-foreground/60" />
              )}
              <span className="text-sm font-medium text-foreground/70">Trailer</span>
            </button>
          )}
        </div>

        {/* Metadata row */}
        <div className="flex items-stretch mt-6 rounded-xl overflow-hidden glass divide-x divide-white/[0.06]">
          <div className="flex-1 flex flex-col items-center justify-center py-3 px-2">
            <span className="text-[10px] text-foreground/30 uppercase tracking-wider font-medium">Release Date</span>
            <span className="text-xs font-semibold text-foreground/80 mt-1">{releaseDate || "N/A"}</span>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center py-3 px-2">
            <span className="text-[10px] text-foreground/30 uppercase tracking-wider font-medium">Director</span>
            <span className="text-xs font-semibold text-foreground/80 mt-1 truncate max-w-full">{director}</span>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center py-3 px-2">
            <span className="text-[10px] text-foreground/30 uppercase tracking-wider font-medium">Rating</span>
            <div className="flex items-center gap-1 mt-1">
              <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
              <span className="text-xs font-semibold text-foreground/80">{rating.toFixed(1)}</span>
            </div>
          </div>
        </div>

        {/* Cast */}
        {cast.length > 0 && (
          <div className="mt-6">
            <h4 className="text-xs text-foreground/30 uppercase tracking-wider font-medium mb-3">Cast</h4>
            <div className="flex flex-wrap gap-2">
              {cast.map((c) => (
                <div key={c.id} className="px-3 py-1.5 rounded-lg glass text-xs text-foreground/60 font-medium">
                  {c.name}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Plot */}
        {detail?.overview && (
          <div className="mt-6">
            <h4 className="text-xs text-foreground/30 uppercase tracking-wider font-medium mb-2">Plot</h4>
            <p className="text-sm text-foreground/50 leading-relaxed">{detail.overview}</p>
          </div>
        )}

        {/* Seasons */}
        {isTV && seasons.length > 0 && (
          <div className="mt-6">
            <div className="flex gap-2 overflow-x-auto scrollbar-none pb-3">
              {seasons.map((s) => (
                <button
                  key={s.season_number}
                  onClick={() => setActiveSeason(s.season_number)}
                  className={`shrink-0 px-4 py-2 rounded-full text-xs font-medium transition-all border ${
                    activeSeason === s.season_number
                      ? "bg-primary/20 border-primary/30 text-primary"
                      : "glass text-foreground/40 hover:text-foreground/60"
                  }`}
                >
                  Season {s.season_number}
                </button>
              ))}
            </div>

            <div className="flex gap-3 overflow-x-auto scrollbar-none pb-2">
              {seasons
                .filter((s) => s.season_number === activeSeason)
                .map((s) => {
                  const seasonPoster = tmdbImg(s.poster_path, "w185")
                  return (
                    <div key={s.id} className="shrink-0 w-[100px]">
                      <div className="aspect-[2/3] rounded-xl overflow-hidden border border-white/[0.08] bg-card">
                        {seasonPoster ? (
                          <Image src={seasonPoster} alt={s.name} width={100} height={150} className="w-full h-full object-cover" unoptimized />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <span className="text-[9px] text-foreground/20 text-center">{s.name}</span>
                          </div>
                        )}
                      </div>
                      <p className="text-[10px] text-foreground/40 mt-1.5 truncate">{s.name}</p>
                      <p className="text-[9px] text-foreground/20">{s.episode_count} episodes</p>
                    </div>
                  )
                })}
            </div>
          </div>
        )}
        
        {similar.length > 0 && (
          <div className="mt-6">
            <h4 className="text-xs text-foreground/30 uppercase tracking-wider font-medium mb-3">More Like This</h4>
            <div className="flex gap-3 overflow-x-auto scrollbar-none pb-2">
              {similar.map((item) => (
                <PosterCard key={item.id} item={item} size="small" onPress={(i) => setSelectedContent(i)} />
              ))}
            </div>
          </div>
        )}
      </div>

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-sm z-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary/40" />
        </div>
      )}

      {showTrailer && trailerVideoId && (
        <YouTubePlayer
          videoId={trailerVideoId}
          title={title}
          onClose={() => setShowTrailer(false)}
        />
      )}
    </div>
  )
}
