"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { motion } from "framer-motion"
import { ArrowLeft, Heart, Loader2, Star } from "lucide-react"
import { GlassButton, GlassCard, GlassIconButton, GlassSectionHeader } from "@/components/ui/liquid-glass"
import { getReleaseYear, getMovieDetails, getTVDetails, tmdbImg, type TMDBDetail, type TMDBMovie } from "@/lib/tmdb"
import { removeFromFavorites } from "@/lib/user-data"
import { tmdbFavoriteKey, usePlayerStore } from "@/store/use-player-store"
import { t } from "@/lib/app-language"

interface FavoritesScreenProps {
  onBack: () => void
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

export function FavoritesScreen({ onBack }: FavoritesScreenProps) {
  const { setSelectedContent, navigateTo, appLanguage } = usePlayerStore()
  const favoriteKeys = usePlayerStore((state) => state.favorites)
  const toggleTmdbFavorite = usePlayerStore((state) => state.toggleTmdbFavorite)
  const [items, setItems] = useState<TMDBMovie[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const reload = useCallback(async () => {
    setLoading(true)
    setError(false)
    try {
      const keys = favoriteKeys.filter((key) => key.startsWith("tmdb:"))
      const details = await Promise.all(
        keys.map(async (key) => {
          try {
            const [, rawId, mediaType] = key.split(":")
            const tmdbId = Number(rawId)
            if (!tmdbId) return null
            return mediaType === "movie"
              ? mapDetailToMovie(await getMovieDetails(tmdbId), "movie")
              : mapDetailToMovie(await getTVDetails(tmdbId), "tv")
          } catch {
            return null
          }
        }),
      )
      const seen = new Set<string>()
      setItems(
        (details.filter(Boolean) as TMDBMovie[]).filter((item) => {
          const key = `${item.id}-${item.media_type}`
          if (seen.has(key)) return false
          seen.add(key)
          return true
        }),
      )
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [favoriteKeys])

  useEffect(() => {
    void reload()
  }, [reload])

  const handleOpen = useCallback((item: TMDBMovie) => {
    setSelectedContent(item)
    navigateTo("detail")
  }, [navigateTo, setSelectedContent])

  const handleUnfavorite = useCallback((item: TMDBMovie) => {
    const mediaType: "movie" | "tv" = item.media_type === "tv" ? "tv" : "movie"
    toggleTmdbFavorite(item.id, mediaType)
    void removeFromFavorites(item.id, mediaType)
    setItems((current) => current.filter((entry) => !(entry.id === item.id && entry.media_type === item.media_type)))
  }, [toggleTmdbFavorite])

  const header = useMemo(
    () => (
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <GlassIconButton onClick={onBack} size="sm" className="h-11 w-11 bg-white/[0.06] text-white/86">
            <ArrowLeft className="h-5 w-5" />
          </GlassIconButton>
          <div>
            <h1 className="text-[26px] font-semibold tracking-[-0.04em] text-white">{t(appLanguage, "favorites")}</h1>
            <div className="text-[11px] uppercase tracking-[0.2em] text-white/38">Saved titles</div>
          </div>
        </div>
        {items.length > 0 && <span className="text-[15px] text-white/42">{items.length}</span>}
      </div>
    ),
    [appLanguage, items.length, onBack],
  )

  return (
    <div className="relative flex flex-1 flex-col overflow-y-auto pb-36 pt-5 safe-area-top">
      <div className="screen-sheen" />
      <div className="px-5">
        {header}
        <GlassSectionHeader title={t(appLanguage, "favoriteTitles")} subtitle="Saved TMDB" action={<span className="text-[15px] text-white/42">{items.length}</span>} className="mb-3" />
      </div>

      <div className="px-5">
        {loading ? (
          <div className="flex flex-col items-center gap-3 py-16">
            <Loader2 className="h-7 w-7 animate-spin text-white/56" />
            <div className="text-sm text-white/56">Loading favorites...</div>
          </div>
        ) : error ? (
          <GlassCard className="rounded-[30px] px-5 py-10 text-center">
            <div className="text-sm text-white/64">Could not load favorites.</div>
            <GlassButton onClick={() => void reload()} variant="primary" className="mt-5 justify-center rounded-[22px] px-6 py-3 text-[15px]">
              Retry
            </GlassButton>
          </GlassCard>
        ) : items.length === 0 ? (
          <GlassCard className="rounded-[30px] px-5 py-12 text-center">
            <Heart className="mx-auto h-8 w-8 text-white/28" />
            <div className="mt-4 text-sm text-white/64">{t(appLanguage, "noFavorites")}</div>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((item) => {
              const title = item.title || item.name || "Untitled"
              const year = getReleaseYear(item)
              const poster = tmdbImg(item.poster_path, "w342")
              return (
                <motion.div
                  key={`${item.id}-${item.media_type}`}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: "spring", stiffness: 300, damping: 26 }}
                  className="relative min-w-0"
                >
                  <button onClick={() => handleOpen(item)} className="block w-full text-left">
                    <div className="relative aspect-[0.72] overflow-hidden rounded-[22px] border border-white/8 bg-card/70 shadow-[0_16px_30px_rgba(0,0,0,0.28)]">
                      {poster ? (
                        <Image src={poster} alt={title} fill className="object-cover" sizes="(min-width:1024px) 25vw, (min-width:640px) 33vw, 50vw" unoptimized />
                      ) : (
                        <div className="flex h-full items-center justify-center px-3 text-center text-[11px] text-white/40">{title}</div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/34 via-transparent to-transparent" />
                    </div>
                    <div className="px-1 pt-2">
                      <div className="truncate text-[12px] font-medium text-white/92">{title}</div>
                      <div className="mt-1 flex items-center gap-1.5 text-[10px] text-white/52">
                        {year && <span>{year}</span>}
                        {item.vote_average > 0 && (
                          <span className="flex items-center gap-0.5 text-amber-300">
                            <span className="text-white/28">•</span>
                            <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />
                            {item.vote_average.toFixed(1)}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                  <button
                    onClick={(event) => {
                      event.preventDefault()
                      event.stopPropagation()
                      handleUnfavorite(item)
                    }}
                    className="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-black/38 backdrop-blur-xl transition-transform active:scale-90"
                    aria-label={`Remove ${title} from favorites`}
                  >
                    <Heart className="h-3.5 w-3.5 fill-rose-400 text-rose-400" />
                  </button>
                </motion.div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}