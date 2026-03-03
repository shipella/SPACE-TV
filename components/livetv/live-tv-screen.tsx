"use client"

import { useMemo, useState } from "react"
import { usePlayerStore } from "@/store/use-player-store"
import { useProfileStore } from "@/store/use-profile-store"
import { parseM3U, type Channel } from "@/lib/m3u-parser"
import { ArrowLeft, Radio, Tv, Film, Music, Heart, BookOpen, Gamepad2, Sparkles, Loader2 } from "lucide-react"
import Image from "next/image"
import { cn } from "@/lib/utils"

interface LiveTVScreenProps {
  onPlayChannel: (channel: Channel) => void
  onBack: () => void
}

const CATEGORY_COLORS: Record<string, string> = {
  movies: "bg-purple-500/80 border-purple-400 text-white",
  movie: "bg-purple-500/80 border-purple-400 text-white",
  film: "bg-purple-500/80 border-purple-400 text-white",
  entertainment: "bg-pink-500/80 border-pink-400 text-white",
  music: "bg-green-500/80 border-green-400 text-white",
  kids: "bg-yellow-500/80 border-yellow-400 text-black",
  children: "bg-yellow-500/80 border-yellow-400 text-black",
  news: "bg-blue-500/80 border-blue-400 text-white",
  sports: "bg-red-500/80 border-red-400 text-white",
  religion: "bg-amber-600/80 border-amber-500 text-white",
  religious: "bg-amber-600/80 border-amber-500 text-white",
  documentary: "bg-cyan-500/80 border-cyan-400 text-white",
  docs: "bg-cyan-500/80 border-cyan-400 text-white",
  gaming: "bg-indigo-500/80 border-indigo-400 text-white",
  game: "bg-indigo-500/80 border-indigo-400 text-white",
  radio: "bg-teal-500/80 border-teal-400 text-white",
  local: "bg-orange-500/80 border-orange-400 text-white",
  international: "bg-violet-500/80 border-violet-400 text-white",
}

function getCategoryColor(category: string): string {
  const lower = category.toLowerCase()
  for (const [key, color] of Object.entries(CATEGORY_COLORS)) {
    if (lower.includes(key)) return color
  }
  return "bg-gray-500/80 border-gray-400 text-white"
}

export function LiveTVScreen({ onPlayChannel, onBack }: LiveTVScreenProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const { playlist, setLoadingPlaylist, setPlaylist, playlistError, isLoadingPlaylist } = usePlayerStore()
  const { profiles, activeProfileId } = useProfileStore()
  const activeProfile = profiles.find((p) => p.id === activeProfileId)

  const channels = playlist?.channels || []
  
  const categories = useMemo(() => {
    const cats = new Set<string>()
    channels.forEach((ch) => {
      if (ch.group && ch.group !== "Uncategorized") {
        cats.add(ch.group)
      }
    })
    return Array.from(cats).sort()
  }, [channels])

  const filteredChannels = useMemo(() => {
    if (!selectedCategory) return channels
    return channels.filter((ch) => ch.group === selectedCategory)
  }, [channels, selectedCategory])

  const featuredChannels = useMemo(() => {
    return channels.slice(0, 10)
  }, [channels])

  const groupByCategory = useMemo(() => {
    const grouped: Record<string, Channel[]> = {}
    channels.forEach((ch) => {
      const group = ch.group || "Other"
      if (!grouped[group]) grouped[group] = []
      grouped[group].push(ch)
    })
    return grouped
  }, [channels])

  if (!playlist && activeProfile) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary/40" />
        <p className="text-sm text-foreground/40 mt-2">Loading channels...</p>
      </div>
    )
  }

  if (!playlist) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <Tv className="h-12 w-12 text-foreground/20 mb-4" />
        <p className="text-sm text-foreground/40">No playlist loaded</p>
        <p className="text-xs text-foreground/20 mt-1">Add an M3U URL in your profile</p>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col pb-28 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 pt-4 pb-3 safe-area-top">
        <button onClick={onBack} className="flex h-10 w-10 items-center justify-center rounded-full glass" aria-label="Go back">
          <ArrowLeft className="h-5 w-5 text-foreground/60" />
        </button>
        <h1 className="text-lg font-semibold text-foreground">Live TV</h1>
        <span className="text-xs text-primary/60 bg-primary/10 px-2 py-0.5 rounded-full">
          {channels.length} channels
        </span>
      </div>

      {/* Category filter pills */}
      {categories.length > 0 && (
        <div className="px-5 pb-3">
          <div className="flex gap-2 overflow-x-auto scrollbar-none pb-2">
            <button
              onClick={() => setSelectedCategory(null)}
              className={cn(
                "shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-all",
                !selectedCategory
                  ? "bg-primary/20 border-primary/30 text-primary"
                  : "glass text-foreground/40 hover:text-foreground/60 border-transparent"
              )}
            >
              All
            </button>
            {categories.slice(0, 12).map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat === selectedCategory ? null : cat)}
                className={cn(
                  "shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-all",
                  getCategoryColor(cat),
                  selectedCategory === cat ? "ring-2 ring-white/50" : "opacity-70 hover:opacity-100"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Featured channels horizontal scroll */}
      {featuredChannels.length > 0 && !selectedCategory && (
        <div className="pb-4">
          <h3 className="text-xs uppercase tracking-wider text-foreground/30 font-medium px-5 mb-3">Featured</h3>
          <div className="flex gap-3 overflow-x-auto scrollbar-none px-5 pb-2">
            {featuredChannels.map((channel) => (
              <button
                key={channel.id}
                onClick={() => onPlayChannel(channel)}
                className="shrink-0 w-40 group"
              >
                <div className="aspect-video rounded-xl overflow-hidden bg-card border border-white/5 relative">
                  {channel.logo ? (
                    <img src={channel.logo} alt={channel.name} className="w-full h-full object-contain p-3" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Tv className="h-8 w-8 text-foreground/20" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <div className="w-10 h-10 rounded-full bg-primary/80 flex items-center justify-center">
                      <Tv className="h-5 w-5 text-white" />
                    </div>
                  </div>
                  {channel.group && channel.group !== "Uncategorized" && (
                    <span className={cn("absolute top-2 left-2 px-2 py-0.5 rounded text-[9px] font-medium", getCategoryColor(channel.group))}>
                      {channel.group}
                    </span>
                  )}
                </div>
                <p className="text-xs text-foreground/70 mt-2 truncate text-left">{channel.name}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* All channels / filtered */}
      <div className="flex-1 overflow-y-auto px-5">
        <h3 className="text-xs uppercase tracking-wider text-foreground/30 font-medium sticky top-0 py-2 bg-background/80 backdrop-blur-sm -mx-5 px-5 mb-2">
          {selectedCategory || "All Channels"}
        </h3>
        
        {filteredChannels.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Radio className="h-10 w-10 text-foreground/20 mb-3" />
            <p className="text-sm text-foreground/40">No channels found</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 pb-4">
            {filteredChannels.map((channel) => (
              <button
                key={channel.id}
                onClick={() => onPlayChannel(channel)}
                className="flex items-center gap-3 p-3 rounded-xl glass hover:bg-white/[0.06] transition-all text-left"
              >
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-card shrink-0 relative">
                  {channel.logo ? (
                    <img src={channel.logo} alt={channel.name} className="w-full h-full object-contain p-1" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Tv className="h-5 w-5 text-foreground/30" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground truncate">{channel.name}</p>
                  {channel.group && channel.group !== "Uncategorized" && (
                    <span className={cn("inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-medium", getCategoryColor(channel.group))}>
                      {channel.group}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
