"use client"

import Image from "next/image"
import { tmdbImg, getGenreNames, genreTagClass, getReleaseYear, isNewRelease, type TMDBMovie } from "@/lib/tmdb"
import { Star } from "lucide-react"

interface PosterCardProps {
  item: TMDBMovie
  size?: "small" | "medium" | "large"
  onPress?: (item: TMDBMovie) => void
  showMeta?: boolean
}

export function PosterCard({ item, size = "medium", onPress, showMeta = true }: PosterCardProps) {
  const posterUrl = tmdbImg(item.poster_path, size === "small" ? "w185" : "w342")
  const title = item.title || item.name || "Unknown"
  const year = getReleaseYear(item)
  const isNew = isNewRelease(item)
  const genres = getGenreNames(item.genre_ids || []).slice(0, 2)

  const sizeClasses = {
    small: "w-[100px]",
    medium: "w-[140px]",
    large: "w-[160px]",
  }

  return (
    <button
      onClick={() => onPress?.(item)}
      className={`${sizeClasses[size]} flex flex-col gap-1.5 shrink-0 group text-left`}
    >
      <div className="relative aspect-[2/3] w-full rounded-2xl overflow-hidden border border-white/[0.08] bg-card group-active:scale-[0.96] transition-transform duration-200 shadow-lg shadow-black/30">
        {posterUrl ? (
          <Image
            src={posterUrl}
            alt={title}
            fill
            className="object-cover"
            sizes={size === "small" ? "100px" : size === "medium" ? "140px" : "160px"}
            unoptimized
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <span className="text-[10px] text-foreground/20 text-center px-2">{title}</span>
          </div>
        )}
        {/* Hover overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

        {/* NEW badge */}
        {isNew && (
          <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wider border tag-new">
            New
          </div>
        )}

        {/* Genre tags at bottom of poster */}
        {genres.length > 0 && size !== "small" && (
          <div className="absolute bottom-2 left-2 right-2 flex flex-wrap gap-1">
            {genres.map((g) => (
              <span
                key={g}
                className={`px-1.5 py-0.5 rounded text-[8px] font-semibold border ${genreTagClass(g)}`}
              >
                {g}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Meta info below poster */}
      {showMeta && (
        <div className="flex flex-col gap-0.5 px-0.5">
          <span className="text-[11px] text-foreground/60 font-medium truncate w-full leading-tight">
            {title}
          </span>
          <div className="flex items-center gap-1.5">
            {year && <span className="text-[10px] text-foreground/30">{year}</span>}
            {item.vote_average > 0 && (
              <>
                {year && <span className="text-foreground/15 text-[8px]">{"·"}</span>}
                <div className="flex items-center gap-0.5">
                  <Star className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
                  <span className="text-[10px] font-semibold text-amber-400">
                    {item.vote_average.toFixed(1)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </button>
  )
}
