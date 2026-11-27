"use client"

import { useState, useMemo } from "react"
import { usePlayerStore } from "@/store/use-player-store"
import { GlassCard } from "@/components/ui/glass-card"
import { X, Search } from "lucide-react"
import Image from "next/image"

interface CategoriesDrawerProps {
  open: boolean
  onClose: () => void
  onSelectCategory: (category: string) => void
}

type CategoryTab = "TV" | "Movies" | "Series"

export function CategoriesDrawer({ open, onClose, onSelectCategory }: CategoriesDrawerProps) {
  const playlist = usePlayerStore((s) => s.playlist)
  const [activeTab, setActiveTab] = useState<CategoryTab>("TV")
  const [searchQuery, setSearchQuery] = useState("")

  const groups = useMemo(() => {
    if (!playlist) return []
    return playlist.groups
  }, [playlist])

  const filteredGroups = useMemo(() => {
    if (!searchQuery.trim()) return groups
    const q = searchQuery.toLowerCase()
    return groups.filter((g) => g.toLowerCase().includes(q))
  }, [groups, searchQuery])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-40 flex">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Drawer */}
      <div className="relative z-10 flex w-[85%] max-w-sm flex-col bg-background/95 backdrop-blur-2xl border-r border-white/[0.06] animate-float-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 safe-area-top">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full glass"
              aria-label="Close categories"
            >
              <X className="h-4 w-4 text-foreground/60" />
            </button>
            <div className="flex items-center gap-2">
              <Image
                src="/images/spacetv-logo.jpg"
                alt="Space TV"
                width={22}
                height={22}
                className="rounded-sm"
                unoptimized
              />
              <span className="text-xs font-bold tracking-tight text-foreground/60">
                SPACE<span className="text-[6px] align-super text-foreground/20">{"®"}</span>
                <span className="text-[7px] tracking-[0.1em] uppercase text-foreground/20 ml-1">TV</span>
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-foreground/30" />
          </div>
        </div>

        {/* Categories header + search */}
        <div className="px-5 pb-3">
          <h2 className="text-lg font-bold text-foreground mb-3">Categories</h2>

          {/* Search */}
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-foreground/20" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search categories..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.07] text-foreground text-xs placeholder:text-foreground/20 focus:outline-none focus:border-white/[0.15] transition-colors"
            />
          </div>

          {/* Tab selector */}
          <div className="flex rounded-xl bg-white/[0.04] border border-white/[0.06] p-1">
            {(["TV", "Movies", "Series"] as CategoryTab[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2 rounded-lg text-xs font-medium transition-all ${
                  activeTab === tab
                    ? "bg-white/[0.1] text-foreground shadow-sm"
                    : "text-foreground/30 hover:text-foreground/50"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Group list */}
        <div className="flex-1 overflow-y-auto px-5 pb-6">
          <div className="flex flex-col gap-1">
            {filteredGroups.length > 0 ? (
              filteredGroups.map((group) => (
                <button
                  key={group}
                  onClick={() => {
                    onSelectCategory(group)
                    onClose()
                  }}
                  className="flex items-center w-full px-4 py-3 rounded-xl text-left text-sm text-foreground/60 font-medium hover:bg-white/[0.04] hover:text-foreground/80 transition-colors active:scale-[0.98]"
                >
                  {group}
                </button>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-12 gap-2">
                <span className="text-xs text-foreground/20">No categories found</span>
                <span className="text-[10px] text-foreground/10">Add an M3U playlist to see categories</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
