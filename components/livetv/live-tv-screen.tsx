"use client"

import { useMemo, useState } from "react"
import Image from "next/image"
import { Filter, Radio, Search, Tv } from "lucide-react"
import { GlassCard, GlassChip, GlassIconButton, GlassSidebarSheet } from "@/components/ui/liquid-glass"
import { t } from "@/lib/app-language"
import { usePlayerStore } from "@/store/use-player-store"
import { useProfileStore } from "@/store/use-profile-store"
import type { Channel } from "@/lib/m3u-parser"

interface LiveTVScreenProps {
  onPlayChannel: (channel: Channel) => void
  onBack: () => void
}

const LIVE_TV_BANNER = "https://images.unsplash.com/photo-1593784991095-a205069470b6?auto=format&fit=crop&w=1600&q=80"

export function LiveTVScreen({ onPlayChannel, onBack: _onBack }: LiveTVScreenProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All")
  const [query, setQuery] = useState("")
  const [drawerOpen, setDrawerOpen] = useState(false)
  const { playlist, viewMode, appLanguage } = usePlayerStore()
  const { profiles, activeProfileId } = useProfileStore()
  const activeProfile = profiles.find((p) => p.id === activeProfileId)

  const channels = playlist?.channels || []

  const categories = useMemo(() => {
    const cats = new Set<string>()
    channels.forEach((channel) => {
      if (channel.group && channel.group !== "Uncategorized") {
        cats.add(channel.group)
      }
    })
    return ["All", ...Array.from(cats).sort()]
  }, [channels])

  const filteredChannels = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return channels.filter((channel) => {
      const matchesCategory = selectedCategory === "All" || channel.group === selectedCategory
      const value = `${channel.name} ${channel.group} ${channel.tvgName || ""}`.toLowerCase()
      const matchesQuery = !normalized || value.includes(normalized)
      return matchesCategory && matchesQuery
    })
  }, [channels, query, selectedCategory])

  if (!playlist && activeProfile) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 text-center text-sm text-white/58">
        Loading channels...
      </div>
    )
  }

  if (!playlist) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <Tv className="mb-4 h-12 w-12 text-white/20" />
        <p className="text-sm text-white/44">No playlist loaded</p>
        <p className="mt-1 text-xs text-white/26">Add an M3U URL in your profile to populate Live TV.</p>
      </div>
    )
  }

  return (
    <>
      <div className="relative flex flex-1 flex-col overflow-y-auto pb-32 pt-5 safe-area-top">
        <div className="screen-sheen" />

        <div className="px-5">
          <div className="relative overflow-hidden rounded-[28px] bg-[#0a111d]">
            <div className="relative aspect-[2.1]">
              <Image src={LIVE_TV_BANNER} alt="Watching TV on a couch" fill className="object-cover" unoptimized />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,10,18,0.12),rgba(4,10,18,0.18)_35%,rgba(4,10,18,0.92)_100%)]" />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-black/24 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-white/78">
                  <Radio className="h-3 w-3" />
                  Live TV
                </div>
                <h1 className="text-[28px] font-semibold tracking-[-0.05em] text-white">Live TV</h1>
                <p className="mt-1 max-w-[15rem] text-xs leading-5 text-white/62">Browse loaded channels with a reveal sidebar and quick search.</p>
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-[24px] bg-black/26 p-4 backdrop-blur-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-white/76">
                  <Radio className="h-3.5 w-3.5" />
                  Live Grid
                </div>
                <p className="max-w-[16rem] text-xs leading-5 text-white/56">All loaded M3U channels with mobile-sized cards.</p>
              </div>

              <GlassIconButton
                onClick={() => setDrawerOpen(true)}
                className="h-11 w-11 rounded-[18px] text-white"
                aria-label="Open Live TV categories"
              >
                <Filter className="h-5 w-5" />
              </GlassIconButton>
            </div>

            <div className="mt-4 flex items-center gap-3 rounded-[20px] border border-white/8 bg-white/[0.04] px-3.5 py-2.5">
              <Search className="h-4 w-4 text-white/40" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t(appLanguage, "searchChannelsPlaceholder")}
                className="min-w-0 flex-1 bg-transparent text-[13px] text-white placeholder:text-white/32 focus:outline-none"
              />
              <span className="text-[10px] uppercase tracking-[0.18em] text-white/34">{filteredChannels.length}</span>
            </div>
          </div>
        </div>

        <div className="px-5 pt-6">
          {filteredChannels.length === 0 ? (
            <GlassCard className="rounded-[28px] px-5 py-8 text-center text-sm text-white/54">No channels match this filter.</GlassCard>
          ) : (
            <div className={viewMode === "grid" ? "grid grid-cols-2 gap-2.5" : "flex flex-col gap-2.5"}>
              {filteredChannels.map((channel) => (
                <button
                  key={channel.id}
                  onClick={() => onPlayChannel(channel)}
                  className={viewMode === "grid" ? "flex items-center gap-3 rounded-[22px] bg-black/28 px-3 py-3 text-left transition-transform duration-200 active:scale-[0.98]" : "flex items-center gap-3 rounded-[24px] bg-black/28 px-3.5 py-3.5 text-left transition-transform duration-200 active:scale-[0.98]"}
                >
                  <div className={viewMode === "grid" ? "flex h-12 w-12 items-center justify-center overflow-hidden rounded-[16px] bg-white/6" : "flex h-14 w-14 items-center justify-center overflow-hidden rounded-[18px] bg-white/6"}>
                    {channel.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={channel.logo} alt={channel.name} className="h-9 w-9 object-contain" crossOrigin="anonymous" />
                    ) : (
                      <Tv className="h-4.5 w-4.5 text-white/30" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className={viewMode === "grid" ? "truncate text-[13px] font-semibold text-white" : "truncate text-sm font-semibold text-white"}>{channel.name}</div>
                    <div className="flex items-center gap-1.5 pt-1">
                      <span className={channel.streamStatus === "offline" ? "h-1.5 w-1.5 rounded-full bg-zinc-500" : channel.streamStatus === "live" ? "h-1.5 w-1.5 rounded-full bg-emerald-400" : "h-1.5 w-1.5 rounded-full bg-amber-300"} />
                      <div className="truncate text-[10px] uppercase tracking-[0.16em] text-white/38">{channel.group || "Uncategorized"}</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className={drawerOpen ? "fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" : "pointer-events-none fixed inset-0 z-40 bg-transparent"} onClick={() => setDrawerOpen(false)} />

      <GlassSidebarSheet open={drawerOpen} className="safe-area-top safe-area-bottom w-[82%] max-w-[300px] overflow-y-auto p-4">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-[0.28em] text-white/38">Reveal</div>
            <h2 className="mt-2 text-[24px] font-semibold tracking-[-0.05em] text-white">Categories</h2>
          </div>
          <GlassChip onClick={() => setDrawerOpen(false)} className="px-3 py-2 text-xs">Close</GlassChip>
        </div>

        <div className="space-y-2 overflow-y-auto pb-6">
          {categories.map((category) => {
            const active = selectedCategory === category
            const count = category === "All" ? channels.length : channels.filter((channel) => channel.group === category).length

            return (
              <button
                key={category}
                onClick={() => {
                  setSelectedCategory(category)
                  setDrawerOpen(false)
                }}
                className={active ? "flex w-full items-center justify-between rounded-[20px] bg-white/[0.08] px-3.5 py-3 text-left text-white" : "flex w-full items-center justify-between rounded-[20px] bg-black/20 px-3.5 py-3 text-left text-white/74"}
              >
                <span className="text-[13px] font-semibold">{category}</span>
                <span className="rounded-full bg-black/20 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-white/54">{count}</span>
              </button>
            )
          })}
        </div>
      </GlassSidebarSheet>
    </>
  )
}
