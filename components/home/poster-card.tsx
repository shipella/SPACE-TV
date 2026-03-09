"use client"

import Image from "next/image"
import { Star } from "lucide-react"
import { getReleaseYear, tmdbImg, type TMDBMovie } from "@/lib/tmdb"

interface PosterCardProps {
  item: TMDBMovie
  size?: "small" | "medium" | "large"
  onPress?: (item: TMDBMovie) => void
  showMeta?: boolean
}

const sizeMap = {
  small: "w-[108px]",
  medium: "w-[118px]",
  large: "w-[138px]",
}

export function PosterCard({ item, size = "medium", onPress, showMeta = true }: PosterCardProps) {
  const posterUrl = tmdbImg(item.poster_path, size === "large" ? "w342" : "w185")
  const title = item.title || item.name || "Unknown"
  const year = getReleaseYear(item)

  return (
    <button onClick={() => onPress?.(item)} className={`${sizeMap[size]} shrink-0 text-left`}>
      <div className="relative aspect-[0.72] overflow-hidden rounded-[22px] border border-white/8 bg-card/70 shadow-[0_16px_30px_rgba(0,0,0,0.28)] transition-transform duration-200 active:scale-[0.97]">
        {posterUrl ? (
          <Image
            src={posterUrl}
            alt={title}
            fill
            className="object-cover"
            sizes={size === "large" ? "138px" : size === "medium" ? "118px" : "108px"}
            unoptimized
          />
        ) : (
          <div className="flex h-full items-center justify-center px-3 text-center text-[11px] text-white/40">{title}</div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/34 via-transparent to-transparent" />
      </div>

      {showMeta && (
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
      )}
    </button>
  )
}
