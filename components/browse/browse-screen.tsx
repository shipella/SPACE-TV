"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Image from "next/image"
import { motion } from "framer-motion"
import { ArrowLeft, Loader2 } from "lucide-react"
import { PosterCard } from "@/components/home/poster-card"
import { GlassButton, GlassCard, GlassIconButton, GlassSectionHeader } from "@/components/ui/liquid-glass"
import { t } from "@/lib/app-language"
import { getTopAnime } from "@/lib/anime"
import { getNowPlayingMovies, getPopularMovies, getPopularTV, tmdbImg, type TMDBMovie } from "@/lib/tmdb"
import { usePlayerStore } from "@/store/use-player-store"

interface BrowseScreenProps {
  onBack: () => void
}

function getBrowseLoader(section: "new" | "movies" | "series" | "anime") {
  if (section === "new") return getNowPlayingMovies
  if (section === "series") return getPopularTV
  if (section === "anime") return getTopAnime
  return getPopularMovies
}

export function BrowseScreen({ onBack }: BrowseScreenProps) {
  const { browseSection, browseTitle, setSelectedContent, navigateTo, viewMode, appLanguage } = usePlayerStore()
  const [items, setItems] = useState<TMDBMovie[]>([])
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)

  const loadPage = useCallback(
    async (nextPage: number, append: boolean) => {
      const loader = getBrowseLoader(browseSection)
      if (append) setLoadingMore(true)
      else setLoading(true)

      try {
        const results = await loader(nextPage)
        setItems((current) => {
          if (!append) return results

          const seen = new Set(current.map((item) => item.id))
          return [...current, ...results.filter((item) => !seen.has(item.id))]
        })
        setPage(nextPage)
      } finally {
        setLoading(false)
        setLoadingMore(false)
      }
    },
    [browseSection],
  )

  useEffect(() => {
    loadPage(1, false)
  }, [loadPage])

  const handleSelect = useCallback(
    (item: TMDBMovie) => {
      setSelectedContent(item)
      navigateTo("detail")
    },
    [navigateTo, setSelectedContent],
  )

  const canLoadMore = useMemo(() => items.length > 0 && page < 25, [items.length, page])

  return (
    <div className="relative flex flex-1 flex-col overflow-y-auto pb-28 pt-4 safe-area-top lg:pl-[166px] xl:pl-[172px] lg:pt-4">
      <div className="screen-sheen" />

      <div className="sticky top-0 z-20 px-5 pb-4 backdrop-blur-[10px]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <GlassIconButton onClick={onBack} size="sm" aria-label="Go back">
              <ArrowLeft className="h-5 w-5 text-white/78" />
            </GlassIconButton>
            <div>
              <div className="text-[11px] uppercase tracking-[0.24em] text-white/34">{t(appLanguage, "tmdbBrowser")}</div>
              <h1 className="text-[28px] font-semibold tracking-[-0.05em] text-white">{browseTitle}</h1>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-1 items-center justify-center">
          <GlassCard className="flex items-center gap-3 rounded-full px-4 py-3 text-sm text-white/60">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading {browseTitle.toLowerCase()}
          </GlassCard>
        </div>
      ) : (
        <div className="px-5">
          {viewMode === "grid" ? (
            <div className="grid grid-cols-3 gap-x-3 gap-y-6 pb-5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7">
              {items.map((item) => (
                <PosterCard key={`${item.id}-${item.media_type || item.title || item.name}`} item={item} size="small" onPress={handleSelect} />
              ))}
            </div>
          ) : (
            <div className="space-y-3 pb-5">
              {items.map((item) => {
                const title = item.title || item.name || "Untitled"
                const poster = tmdbImg(item.poster_path, "w342")
                return (
                  <button
                    key={`${item.id}-${item.media_type || title}`}
                    onClick={() => handleSelect(item)}
                    className="liquid-panel liquid-panel-medium flex w-full items-center gap-4 rounded-[28px] p-3 text-left"
                  >
                    <div className="relative h-24 w-16 shrink-0 overflow-hidden rounded-[16px] bg-white/6">
                      {poster ? <Image src={poster} alt={title} fill className="object-cover" unoptimized /> : <div className="flex h-full items-center justify-center text-[11px] text-white/28">No art</div>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-base font-semibold text-white">{title}</div>
                      <div className="mt-2 line-clamp-2 text-sm leading-6 text-white/48">{item.overview || "Open details for more information."}</div>
                    </div>
                  </button>
                )
              })}
            </div>
          )}

          {canLoadMore && (
            <div className="pb-8 pt-2 text-center">
              <GlassButton
                onClick={() => loadPage(page + 1, true)}
                disabled={loadingMore}
                className="px-6 py-3 disabled:opacity-60"
              >
                {loadingMore ? "Loading more..." : "Load more from TMDB"}
              </GlassButton>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
