"use client"

import { useEffect, useMemo, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import Image from "next/image"
import { CalendarDays, Filter, Radio, Search, SlidersHorizontal, Tag, Tv, X } from "lucide-react"
import { GlassButton, GlassCard, GlassChip, GlassIconButton, GlassModal } from "@/components/ui/liquid-glass"
import { t } from "@/lib/app-language"
import { loadEpgEntries, type EpgEntry } from "@/lib/epg"
import { usePlayerStore } from "@/store/use-player-store"
import { useProfileStore } from "@/store/use-profile-store"
import type { Channel } from "@/lib/m3u-parser"

interface LiveTVScreenProps {
  onPlayChannel: (channel: Channel) => void
  onBack: () => void
}

type SortMode = "live-first" | "name-asc" | "name-desc"

interface TagPreset {
  id: string
  label: string
  keywords: string[]
}

const LIVE_TV_BANNER = "https://images.unsplash.com/photo-1593784991095-a205069470b6?auto=format&fit=crop&w=1600&q=80"

const TAG_PRESETS: TagPreset[] = [
  { id: "all", label: "All tags", keywords: [] },
  { id: "movies", label: "Movies", keywords: ["movie", "cinema", "film", "vod"] },
  { id: "cooking", label: "Cooking", keywords: ["cook", "food", "kitchen", "chef"] },
  { id: "entertainment", label: "Entertainment", keywords: ["entertain", "variety", "show", "music", "reality", "comedy"] },
  { id: "sports", label: "Sports", keywords: ["sport", "football", "soccer", "nba", "nfl", "cricket", "tennis", "ufc", "f1"] },
  { id: "news", label: "News", keywords: ["news", "cnn", "bbc", "al jazeera", "headline"] },
  { id: "new", label: "New", keywords: ["new", "latest", "premiere"] },
  { id: "anime", label: "Anime", keywords: ["anime"] },
  { id: "kids", label: "Kids / Cartoons", keywords: ["kids", "cartoon", "toon", "nick", "disney", "junior"] },
]

const SORT_OPTIONS: Array<{ id: SortMode; label: string }> = [
  { id: "live-first", label: "Live first" },
  { id: "name-asc", label: "A-Z" },
  { id: "name-desc", label: "Z-A" },
]

function getChannelSearchValue(channel: Channel) {
  return `${channel.name} ${channel.group || ""} ${channel.tvgName || ""}`.toLowerCase()
}

function channelMatchesTag(channel: Channel, tagId: string) {
  if (tagId === "all") return true
  const preset = TAG_PRESETS.find((tag) => tag.id === tagId)
  if (!preset) return true

  const value = getChannelSearchValue(channel)
  return preset.keywords.some((keyword) => value.includes(keyword))
}

function getLivePriority(channel: Channel) {
  if (channel.streamStatus === "live") return 0
  if (channel.streamStatus === "checking") return 1
  return 2
}

export function LiveTVScreen({ onPlayChannel, onBack: _onBack }: LiveTVScreenProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All")
  const [selectedTag, setSelectedTag] = useState<string>("all")
  const [sortMode, setSortMode] = useState<SortMode>("live-first")
  const [query, setQuery] = useState("")
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [showEpg, setShowEpg] = useState(false)
  const [epgLoading, setEpgLoading] = useState(false)
  const [epgEntries, setEpgEntries] = useState<EpgEntry[]>([])

  const { playlist, viewMode, appLanguage } = usePlayerStore()
  const { profiles, activeProfileId } = useProfileStore()
  const activeProfile = profiles.find((profile) => profile.id === activeProfileId)

  const channels = playlist?.channels || []

  const categories = useMemo(() => {
    const groups = new Set<string>()
    channels.forEach((channel) => {
      if (channel.group && channel.group !== "Uncategorized") {
        groups.add(channel.group)
      }
    })
    return ["All", ...Array.from(groups).sort((left, right) => left.localeCompare(right))]
  }, [channels])

  const visibleTags = useMemo(() => {
    return TAG_PRESETS.filter((tag) => tag.id === "all" || channels.some((channel) => channelMatchesTag(channel, tag.id)))
  }, [channels])

  const filteredChannels = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    const nextChannels = channels.filter((channel) => {
      const matchesCategory = selectedCategory === "All" || channel.group === selectedCategory
      const matchesTag = channelMatchesTag(channel, selectedTag)
      const matchesQuery = !normalizedQuery || getChannelSearchValue(channel).includes(normalizedQuery)
      return matchesCategory && matchesTag && matchesQuery
    })

    return [...nextChannels].sort((left, right) => {
      if (sortMode === "name-asc") {
        return left.name.localeCompare(right.name)
      }
      if (sortMode === "name-desc") {
        return right.name.localeCompare(left.name)
      }

      const liveDelta = getLivePriority(left) - getLivePriority(right)
      if (liveDelta !== 0) return liveDelta
      return left.name.localeCompare(right.name)
    })
  }, [channels, query, selectedCategory, selectedTag, sortMode])

  const loadEpg = async () => {
    setEpgLoading(true)
    setShowEpg(true)

    try {
      setEpgEntries((await loadEpgEntries(activeProfile, channels)).slice(0, 120))
    } catch {
      setEpgEntries([])
    } finally {
      setEpgLoading(false)
    }
  }

  useEffect(() => {
    if (!drawerOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [drawerOpen])

  if (!playlist && activeProfile) {
    return <div className="flex flex-1 items-center justify-center px-6 text-center text-sm text-white/58">Loading channels...</div>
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
            <div className="relative aspect-[2.6] lg:aspect-[3.1]">
              <Image src={LIVE_TV_BANNER} alt="Watching TV on a couch" fill className="object-cover" unoptimized />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,10,18,0.12),rgba(4,10,18,0.18)_35%,rgba(4,10,18,0.92)_100%)]" />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-black/24 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-white/78">
                  <Radio className="h-3 w-3" />
                  Live TV
                </div>
                <h1 className="text-[28px] font-semibold tracking-[-0.05em] text-white">Live TV</h1>
                <p className="mt-1 max-w-[16rem] text-xs leading-5 text-white/62">Browse channels, open the filter sidebar, and sort by tags like movies, sports, anime, and kids.</p>
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-[24px] bg-black/26 p-4 backdrop-blur-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-white/76">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Filters ready
                </div>
                <p className="max-w-[16rem] text-xs leading-5 text-white/56">Filter by playlist group, tag, and channel status from the right-side drawer.</p>
              </div>

              <GlassIconButton
                onClick={() => setDrawerOpen(true)}
                className="h-11 w-11 rounded-[18px] text-white"
                aria-label="Open Live TV filters"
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

            <div className="mt-4 flex flex-wrap gap-2">
              <GlassChip onClick={() => void loadEpg()} className="px-3 py-2 text-xs">
                <CalendarDays className="h-3.5 w-3.5" />
                EPG
              </GlassChip>
              <GlassChip active className="px-3 py-2 text-xs">
                {selectedCategory === "All" ? "All categories" : selectedCategory}
              </GlassChip>
              {selectedTag !== "all" && (
                <GlassChip active className="px-3 py-2 text-xs">
                  {visibleTags.find((tag) => tag.id === selectedTag)?.label || selectedTag}
                </GlassChip>
              )}
              <GlassChip className="px-3 py-2 text-xs">{SORT_OPTIONS.find((option) => option.id === sortMode)?.label}</GlassChip>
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

      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/54 backdrop-blur-[2px]"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close filter sidebar"
            />

            <motion.aside
              initial={{ x: "100%", opacity: 0.92 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: "100%", opacity: 0.92 }}
              transition={{ type: "spring", stiffness: 220, damping: 26 }}
              className="fixed inset-y-0 right-0 z-[60] w-[86%] max-w-[360px] overflow-hidden rounded-l-[34px] border-l border-white/10 bg-[#07111d]/92 p-5 backdrop-blur-2xl"
            >
              <div className="flex h-full flex-col overflow-hidden">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <div className="text-[11px] uppercase tracking-[0.28em] text-white/38">Reveal</div>
                  <h2 className="mt-2 text-[24px] font-semibold tracking-[-0.05em] text-white">Channel filters</h2>
                </div>
                <GlassIconButton onClick={() => setDrawerOpen(false)} size="sm" className="h-10 w-10 text-white/82">
                  <X className="h-5 w-5" />
                </GlassIconButton>
              </div>

              <div className="flex-1 overflow-y-auto pr-1">

              <GlassCard className="rounded-[28px] p-4" intensity="strong">
                <div className="mb-3 flex items-center gap-2 text-sm text-white/72">
                  <SlidersHorizontal className="h-4 w-4" />
                  Sort channels
                </div>
                <div className="flex flex-wrap gap-2">
                  {SORT_OPTIONS.map((option) => (
                    <GlassButton
                      key={option.id}
                      onClick={() => setSortMode(option.id)}
                      variant={sortMode === option.id ? "primary" : "ghost"}
                      className="px-4 py-2 text-sm"
                    >
                      {option.label}
                    </GlassButton>
                  ))}
                </div>
              </GlassCard>

              <GlassCard className="mt-4 rounded-[28px] p-4" intensity="strong">
                <div className="mb-3 flex items-center gap-2 text-sm text-white/72">
                  <Tag className="h-4 w-4" />
                  Tags
                </div>
                <div className="flex flex-wrap gap-2">
                  {visibleTags.map((tag) => (
                    <GlassButton
                      key={tag.id}
                      onClick={() => setSelectedTag(tag.id)}
                      variant={selectedTag === tag.id ? "primary" : "ghost"}
                      className="px-4 py-2 text-sm"
                    >
                      {tag.label}
                    </GlassButton>
                  ))}
                </div>
              </GlassCard>

              <GlassCard className="mt-4 rounded-[28px] p-4" intensity="strong">
                <div className="mb-3 text-sm text-white/72">Playlist categories</div>
                <div className="space-y-2 pb-2">
                  {categories.map((category) => {
                    const active = selectedCategory === category
                    const count = category === "All"
                      ? channels.length
                      : channels.filter((channel) => channel.group === category).length

                    return (
                      <button
                        key={category}
                        onClick={() => setSelectedCategory(category)}
                        className={active ? "flex w-full items-center justify-between rounded-[20px] bg-white/[0.08] px-3.5 py-3 text-left text-white" : "flex w-full items-center justify-between rounded-[20px] bg-black/20 px-3.5 py-3 text-left text-white/74"}
                      >
                        <span className="text-[13px] font-semibold">{category}</span>
                        <span className="rounded-full bg-black/20 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-white/54">{count}</span>
                      </button>
                    )
                  })}
                </div>
              </GlassCard>

              <div className="mt-5 flex gap-3 pb-6">
                <GlassButton
                  onClick={() => {
                    setSelectedCategory("All")
                    setSelectedTag("all")
                    setSortMode("live-first")
                    setQuery("")
                  }}
                  variant="ghost"
                  className="flex-1"
                >
                  Reset
                </GlassButton>
                <GlassButton onClick={() => setDrawerOpen(false)} variant="primary" className="flex-1">
                  Done
                </GlassButton>
              </div>
              </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <GlassModal open={showEpg} onClose={() => setShowEpg(false)} className="max-h-[82vh] max-w-3xl overflow-hidden rounded-t-[32px] p-0">
        <div className="flex max-h-[82vh] flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div>
              <div className="text-[11px] uppercase tracking-[0.24em] text-white/38">Guide</div>
              <div className="mt-1 text-xl font-semibold text-white">Live TV EPG</div>
            </div>
            <GlassIconButton onClick={() => setShowEpg(false)} size="sm" className="h-10 w-10 text-white/82">
              <X className="h-5 w-5" />
            </GlassIconButton>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-4">
            {epgLoading ? (
              <div className="text-sm text-white/56">Loading EPG...</div>
            ) : epgEntries.length === 0 ? (
              <div className="text-sm text-white/56">No EPG data available for the active playlist.</div>
            ) : (
              <div className="space-y-3">
                {epgEntries.map((entry) => (
                  <div key={entry.id} className="grid grid-cols-[120px_minmax(0,1fr)_120px] overflow-hidden rounded-[20px] border border-white/8 bg-white/[0.04]">
                    <div className="flex items-center justify-center border-r border-white/8 px-3 py-4 text-sm font-semibold text-white/82">{entry.channelName}</div>
                    <div className="border-r border-white/8 bg-[#2d5cff] px-4 py-4 text-white">
                      <div className="text-sm font-semibold">{entry.title}</div>
                      <div className="mt-2 text-[12px] text-white/82">{entry.start}</div>
                    </div>
                    <div className="px-4 py-4 text-sm text-white/74">
                      <div className="font-medium">Upcoming</div>
                      <div className="mt-2 text-[12px] text-white/48">until {entry.end}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </GlassModal>
    </>
  )
}
