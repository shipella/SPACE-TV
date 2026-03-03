"use client"

import { useState } from "react"
import type { Channel } from "@/lib/m3u-parser"
import { usePlayerStore } from "@/store/use-player-store"
import {
  Heart,
  MoreVertical,
  Play,
  Radio,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface ChannelCardProps {
  channel: Channel
  onPlay: (channel: Channel) => void
}

export function ChannelCard({ channel, onPlay }: ChannelCardProps) {
  const [imgError, setImgError] = useState(false)
  const { toggleFavorite, favorites } = usePlayerStore()
  const isFav = favorites.includes(channel.id)

  return (
    <button
      onClick={() => onPlay(channel)}
      className="group flex flex-col w-full text-left rounded-2xl bg-white/[0.03] border border-white/[0.06] overflow-hidden transition-all hover:bg-white/[0.06] hover:border-white/[0.1] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/20"
    >
      {/* Thumbnail area - 16:9 */}
      <div className="relative aspect-video w-full bg-white/[0.02] overflow-hidden">
        {channel.logo && !imgError ? (
          <img
            src={channel.logo}
            alt={`${channel.name} logo`}
            className="h-full w-full object-contain p-6 opacity-70 group-hover:opacity-100 transition-opacity"
            loading="lazy"
            onError={() => setImgError(true)}
            crossOrigin="anonymous"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Radio className="h-8 w-8 text-foreground/10" />
          </div>
        )}

        {/* Live badge */}
        {channel.isLive && (
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-md bg-red-500/90 px-2 py-0.5">
            <div className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
            <span className="text-[9px] font-bold text-white uppercase tracking-wider">Live</span>
          </div>
        )}

        {/* Play overlay */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/30 transition-colors">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/0 group-hover:bg-white/10 backdrop-blur-sm transition-all scale-75 opacity-0 group-hover:scale-100 group-hover:opacity-100">
            <Play className="h-5 w-5 text-white fill-white" />
          </div>
        </div>
      </div>

      {/* Info */}
      <div className="flex items-start gap-3 p-3">
        {/* Channel icon */}
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/[0.06] mt-0.5">
          {channel.logo && !imgError ? (
            <img
              src={channel.logo}
              alt=""
              className="h-5 w-5 rounded-full object-contain"
              loading="lazy"
              onError={() => setImgError(true)}
              crossOrigin="anonymous"
            />
          ) : (
            <Radio className="h-3.5 w-3.5 text-foreground/30" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-medium text-foreground leading-tight truncate">
            {channel.name}
          </p>
          <p className="text-[11px] text-foreground/30 mt-0.5 truncate">
            {channel.group}
          </p>
        </div>

        {/* Three dot menu */}
        <DropdownMenu>
          <DropdownMenuTrigger
            className="shrink-0 rounded-lg p-1 hover:bg-white/[0.06] transition-colors"
            onClick={(e) => e.stopPropagation()}
          >
            <MoreVertical className="h-4 w-4 text-foreground/30" />
            <span className="sr-only">Channel options</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="bg-[#1a1a1a] border-white/[0.1] rounded-xl"
          >
            <DropdownMenuItem
              onClick={(e) => {
                e.stopPropagation()
                toggleFavorite(channel.id)
              }}
              className="text-foreground/70 focus:bg-white/[0.06] focus:text-foreground rounded-lg"
            >
              <Heart className={`mr-2 h-4 w-4 ${isFav ? "fill-red-400 text-red-400" : ""}`} />
              {isFav ? "Remove from Favorites" : "Add to Favorites"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </button>
  )
}
