"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { GlassCard } from "@/components/ui/glass-card"
import { GlassButton, GlassInput, GlassModal, GlassSettingsRow, GlassToggle } from "@/components/ui/liquid-glass"
import { t } from "@/lib/app-language"
import { tagPlaylistHealth } from "@/lib/iptv-health"
import { clearWatchHistory } from "@/lib/user-data"
import { ArrowLeft, Bell, ChevronRight, Info, Loader2, LogOut, Plus, RefreshCw, Trash2, Tv2 } from "lucide-react"
import { loadProfilePlaylists, validatePlaylistSource } from "@/lib/profile-playlists"
import { getProfilePlaylists, useProfileStore, type Profile, type PlaylistSource } from "@/store/use-profile-store"
import { usePlayerStore } from "@/store/use-player-store"

interface SettingsScreenProps {
  onLogout: () => void
  onOpenProfile: () => void
  onBack: () => void
}

interface SettingsItem {
  icon: typeof Tv2
  label: string
  onClick?: () => void
  action?: React.ReactNode
  chevron?: boolean
  destructive?: boolean
  subtitle?: string
  loading?: boolean
}

interface SettingsGroup {
  title: string
  items: SettingsItem[]
}

function EmptyPlaylistState({ onAdd }: { onAdd: () => void }) {
  return (
    <GlassCard intensity="medium" className="p-5 animate-float-in">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Plus className="h-6 w-6" />
        </div>
        <div className="flex-1">
          <h3 className="text-base font-semibold text-foreground">Add your first playlist</h3>
          <p className="mt-2 text-sm leading-6 text-foreground/45">All M3U playlists were removed. Add a new M3U URL and optional EPG guide to load channels again.</p>
          <GlassButton onClick={onAdd} variant="primary" className="mt-4 px-4 py-2 text-sm">
            Add M3U + EPG
          </GlassButton>
        </div>
      </div>
    </GlassCard>
  )
}

function ToggleRow({ label, enabled, onToggle, subtitle }: { label: string; enabled: boolean; onToggle: () => void; subtitle?: string }) {
  return (
    <div className="flex items-center justify-between border-t border-white/[0.06] pt-5 first:border-t-0 first:pt-0">
      <div>
        <div className="text-[18px] text-white">{label}</div>
        {subtitle && <div className="mt-1 text-[12px] text-white/42">{subtitle}</div>}
      </div>
      <GlassToggle checked={enabled} onClick={onToggle} className="compact-toggle" />
    </div>
  )
}

export function SettingsScreen({ onLogout, onOpenProfile, onBack }: SettingsScreenProps) {
  const profile = useProfileStore((state) => state.getActiveProfile())
  const profiles = useProfileStore((state) => state.profiles)
  const addPlaylistToProfile = useProfileStore((state) => state.addPlaylistToProfile)
  const removePlaylistFromProfile = useProfileStore((state) => state.removePlaylistFromProfile)
  const updateProfileEpg = useProfileStore((state) => state.updateProfileEpg)
  const clearState = usePlayerStore((state) => state.clearState)
  const {
    bufferSize,
    setBufferSize,
    streamReconnectEnabled,
    setStreamReconnectEnabled,
    autoNextEpisodeEnabled,
    setAutoNextEpisodeEnabled,
    autoCaptionLanguage,
    setAutoCaptionLanguage,
    appLanguage,
    setAppLanguage,
    notifyReleaseAlerts,
    setNotifyReleaseAlerts,
    setPlaylist,
    setLoadingPlaylist,
    setPlaylistError,
    clearRecentlyWatched,
    updateChannelStatus,
  } = usePlayerStore()

  const playlists = useMemo(() => getProfilePlaylists(profile), [profile])
  const [showPlaylistInput, setShowPlaylistInput] = useState(playlists.length === 0)
  const [playlistNameInput, setPlaylistNameInput] = useState("")
  const [playlistUrlInput, setPlaylistUrlInput] = useState("")
  const [epgInput, setEpgInput] = useState(profile?.epgUrl || "")
  const [isReloading, setIsReloading] = useState(false)
  const [isSavingPlaylist, setIsSavingPlaylist] = useState(false)
  const [showAboutDialog, setShowAboutDialog] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!showAboutDialog) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [showAboutDialog])

  const handleLogout = () => {
    clearState()
    onLogout()
  }

  const runPlaylistReload = async (targetProfile?: Profile | null) => {
    const nextProfile = targetProfile || profile

    if (!nextProfile) {
      onOpenProfile()
      return
    }

    const nextPlaylists = getProfilePlaylists(nextProfile)
    if (nextPlaylists.length === 0) {
      setPlaylist({ channels: [], groups: [] })
      setPlaylistError("Add at least one M3U playlist")
      return
    }

    setIsReloading(true)
    setLoadingPlaylist(true)

    try {
      const parsed = await loadProfilePlaylists(nextProfile)
      setPlaylist(parsed)
      setPlaylistError(null)
      void tagPlaylistHealth(parsed, (channelId, status) => updateChannelStatus(channelId, status))
    } catch (error: unknown) {
      setPlaylistError(error instanceof Error ? error.message : "Failed to load playlists")
    } finally {
      setLoadingPlaylist(false)
      setIsReloading(false)
    }
  }

  const handleSavePlaylist = async () => {
    if (!profile) {
      onOpenProfile()
      return
    }

    if (!playlistUrlInput.trim()) return

    setIsSavingPlaylist(true)

    let validatedContent: string | undefined
    try {
      validatedContent = await validatePlaylistSource(playlistUrlInput.trim())
    } catch (error) {
      setPlaylistError(error instanceof Error ? error.message : "Failed to load playlist")
      setIsSavingPlaylist(false)
      return
    }

    const nextPlaylist: PlaylistSource = {
      id: `playlist-${Date.now()}`,
      name: playlistNameInput.trim() || `Playlist ${playlists.length + 1}`,
      url: playlistUrlInput.trim(),
      content: validatedContent,
    }

    const nextProfile: Profile = {
      ...profile,
      playlists: [...playlists, nextPlaylist],
      m3uUrl: playlistUrlInput.trim(),
      epgUrl: epgInput.trim(),
      lastUsed: Date.now(),
    }

    try {
      addPlaylistToProfile(profile.id, nextPlaylist)
      updateProfileEpg(profile.id, epgInput)
      await runPlaylistReload(nextProfile)
      setPlaylistNameInput("")
      setPlaylistUrlInput("")
      setShowPlaylistInput(false)
    } finally {
      setIsSavingPlaylist(false)
    }
  }

  const handlePlaylistFile = async (file?: File | null) => {
    if (!profile || !file) return

    const text = await file.text()
    if (!text.includes("#EXTM3U") && !text.includes("#EXTINF")) {
      return
    }

    const nextPlaylist: PlaylistSource = {
      id: `playlist-file-${Date.now()}`,
      name: playlistNameInput.trim() || file.name.replace(/\.[^.]+$/, "") || `Playlist ${playlists.length + 1}`,
      url: `local-file://${file.name}`,
      content: text,
    }

    addPlaylistToProfile(profile.id, nextPlaylist)
    await runPlaylistReload({
      ...profile,
      playlists: [...playlists, nextPlaylist],
      m3uUrl: nextPlaylist.url,
      epgUrl: epgInput.trim(),
    })
    setPlaylistNameInput("")
    setShowPlaylistInput(false)
  }

  const handleRemovePlaylist = async (playlistId: string) => {
    if (!profile) return

    const nextPlaylists = playlists.filter((playlist) => playlist.id !== playlistId)
    removePlaylistFromProfile(profile.id, playlistId)

    if (nextPlaylists.length === 0) {
      setPlaylist({ channels: [], groups: [] })
      setPlaylistError("Add at least one M3U playlist")
      setShowPlaylistInput(true)
      return
    }

    await runPlaylistReload({
      ...profile,
      playlists: nextPlaylists,
      m3uUrl: nextPlaylists[0]?.url,
      epgUrl: epgInput.trim(),
    })
  }

  const handleSaveEpg = async () => {
    if (!profile) {
      onOpenProfile()
      return
    }

    updateProfileEpg(profile.id, epgInput)
    await runPlaylistReload({
      ...profile,
      playlists,
      epgUrl: epgInput.trim(),
    })
  }

  const handleClearCache = () => {
    if (typeof window !== "undefined") {
      localStorage.clear()
    }
    clearState()
  }

  const handleClearHistory = async () => {
    clearRecentlyWatched()
    await clearWatchHistory()
  }

  const handleToggleNotifications = async () => {
    if (!notifyReleaseAlerts) {
      if (typeof window !== "undefined" && "Notification" in window) {
        const permission = await Notification.requestPermission()
        if (permission !== "granted") {
          setNotifyReleaseAlerts(false)
          return
        }

        try {
          new Notification("SpaceTV alerts enabled", {
            body: "You will receive favorite and new release alerts when available.",
          })
        } catch {
          // ignore unsupported notification display
        }
      }
      setNotifyReleaseAlerts(true)
      return
    }

    setNotifyReleaseAlerts(false)
  }

  const settingsGroups: SettingsGroup[] = [
    {
      title: "Playback",
      items: [
        {
          icon: RefreshCw,
          label: "Force Refresh Playlists",
          onClick: () => runPlaylistReload(),
          subtitle: playlists.length > 0 ? `${playlists.length} M3U source(s)` : "No playlists",
          chevron: true,
          loading: isReloading,
        },
      ],
    },
    {
      title: "Account",
      items: [
        {
          icon: Tv2,
          label: "M3U Profile",
          onClick: onOpenProfile,
          subtitle: profile?.name || `${profiles.length} profile(s)`,
          chevron: true,
        },
        {
          icon: Info,
          label: "About Us",
          onClick: () => setShowAboutDialog(true),
          subtitle: "Meet the creator of SpaceTV",
          chevron: true,
        },
      ],
    },
    {
      title: "Data",
      items: [
        {
          icon: Trash2,
          label: "Clear Watch History",
          onClick: handleClearHistory,
          destructive: true,
        },
        {
          icon: Trash2,
          label: "Clear Cache",
          onClick: handleClearCache,
          destructive: true,
        },
      ],
    },
  ]

  return (
    <div className="flex flex-1 flex-col overflow-y-auto pb-28">
      <div className="flex items-center justify-between px-5 pb-4 pt-4 safe-area-top">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="flex h-10 w-10 items-center justify-center rounded-xl glass" aria-label="Go back">
            <ArrowLeft className="h-5 w-5 text-foreground/60" />
          </button>
          <h1 className="text-lg font-bold tracking-tight text-foreground">{t(appLanguage, "settingsTitle")}</h1>
        </div>
        <button onClick={handleLogout} className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-red-400/70 transition-colors hover:bg-red-500/10">
          <LogOut className="h-3.5 w-3.5" />
          Logout
        </button>
      </div>

      <div className="flex flex-col gap-5 px-5">
        <div>
          <div className="mb-2 flex items-center justify-between px-1">
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.15em] text-foreground/25">Playlist Manager</h3>
            <button onClick={() => setShowPlaylistInput((value) => !value)} className="rounded-full border border-white/[0.08] bg-white/[0.04] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
              + Add
            </button>
          </div>

          {playlists.length === 0 ? (
            <EmptyPlaylistState onAdd={() => setShowPlaylistInput(true)} />
          ) : (
            <div className="space-y-3">
              {playlists.map((playlist) => (
                <GlassCard key={playlist.id} intensity="medium" className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <Tv2 className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-foreground">{playlist.name}</div>
                      <div className="mt-1 truncate text-[11px] text-foreground/28">{playlist.url}</div>
                    </div>
                    <button onClick={() => void handleRemovePlaylist(playlist.id)} className="flex h-10 w-10 items-center justify-center rounded-full glass" aria-label={`Delete ${playlist.name}`}>
                      <Trash2 className="h-4 w-4 text-red-400/60" />
                    </button>
                  </div>
                </GlassCard>
              ))}
            </div>
          )}
        </div>

        {showPlaylistInput && (
          <GlassCard intensity="medium" className="p-4 animate-float-in">
            <label className="mb-2 block text-[10px] font-medium uppercase tracking-wider text-foreground/30">Playlist Name</label>
            <GlassInput
              type="text"
              value={playlistNameInput}
              onChange={(event) => setPlaylistNameInput(event.target.value)}
              placeholder="My Sports Playlist"
              className="mb-3 w-full"
            />

            <label className="mb-2 block text-[10px] font-medium uppercase tracking-wider text-foreground/30">M3U Playlist URL</label>
            <GlassInput
              type="url"
              value={playlistUrlInput}
              onChange={(event) => setPlaylistUrlInput(event.target.value)}
              placeholder="http://example.com/playlist.m3u"
              className="mb-3 w-full"
            />

            <label className="mb-2 block text-[10px] font-medium uppercase tracking-wider text-foreground/30">EPG Guide URL (optional)</label>
            <GlassInput
              type="url"
              value={epgInput}
              onChange={(event) => setEpgInput(event.target.value)}
              placeholder="http://example.com/epg.xml"
              className="mb-3 w-full"
            />

            <div className="flex gap-2">
              <GlassButton
                onClick={() => void handleSavePlaylist()}
                disabled={!playlistUrlInput.trim() || isSavingPlaylist}
                variant="primary"
                className="flex-1 justify-center gap-2 rounded-[20px] py-2.5 disabled:opacity-50"
              >
                {isSavingPlaylist && <Loader2 className="h-4 w-4 animate-spin" />}
                {isSavingPlaylist ? "Saving..." : "Save playlist"}
              </GlassButton>
              <GlassButton onClick={() => setShowPlaylistInput(false)} variant="ghost" className="rounded-[20px] px-4 py-2.5 text-sm">
                Cancel
              </GlassButton>
            </div>

            <div className="mt-4 border-t border-white/[0.06] pt-4">
              <div className="mb-2 text-[10px] font-medium uppercase tracking-wider text-foreground/30">Upload M3U File</div>
              <GlassButton onClick={() => fileInputRef.current?.click()} variant="ghost" className="w-full justify-center rounded-[20px] py-2.5 text-sm">
                Upload `.m3u` / `.m3u8`
              </GlassButton>
              <input
                ref={fileInputRef}
                type="file"
                accept=".m3u,.m3u8,text/plain,application/x-mpegURL"
                className="hidden"
                onChange={(event) => void handlePlaylistFile(event.target.files?.[0])}
              />
            </div>
          </GlassCard>
        )}

        <GlassCard intensity="medium" className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-foreground/30">EPG Guide URL</div>
              <div className="mt-1 text-sm text-foreground/70">Optional XMLTV guide for all active playlists</div>
            </div>
            <GlassButton onClick={() => void handleSaveEpg()} variant="primary" className="px-4 py-2 text-xs uppercase tracking-[0.18em]">
              Save EPG
            </GlassButton>
          </div>
          <GlassInput
            type="url"
            value={epgInput}
            onChange={(event) => setEpgInput(event.target.value)}
            placeholder="http://example.com/epg.xml"
            className="w-full"
          />
        </GlassCard>

        <GlassCard intensity="medium" className="space-y-5 p-4">
          <div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-foreground/30">Playback tuning</div>
            <div className="mt-1 text-sm text-foreground/50">Control IPTV buffering, reconnect behavior, and next-episode preferences.</div>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[17px] font-medium text-white">Buffer size</span>
              <span className="text-[14px] text-white/48">{bufferSize}s</span>
            </div>
            <input type="range" min="15" max="120" step="5" value={bufferSize} onChange={(event) => setBufferSize(Number(event.target.value))} className="glass-slider w-full" />
          </div>

          <ToggleRow label="Stream reconnect" enabled={streamReconnectEnabled} onToggle={() => setStreamReconnectEnabled(!streamReconnectEnabled)} subtitle="Retry IPTV streams automatically after network errors." />
          <ToggleRow label="Auto-play next episode" enabled={autoNextEpisodeEnabled} onToggle={() => setAutoNextEpisodeEnabled(!autoNextEpisodeEnabled)} subtitle="Use queued next episodes when available." />
          <ToggleRow label="Notify favorite / new releases" enabled={notifyReleaseAlerts} onToggle={() => void handleToggleNotifications()} subtitle="Request Android/browser notification permission for favorites and fresh releases." />
        </GlassCard>

        <GlassCard intensity="medium" className="space-y-5 p-4">
          <div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-foreground/30">Captions & language</div>
            <div className="mt-1 text-sm text-foreground/50">Choose app language and your preferred auto-caption language for movie and TV playback.</div>
          </div>

          <div>
            <div className="mb-3 text-[17px] font-medium text-white">{t(appLanguage, "language")}</div>
            <div className="flex gap-3">
              <button onClick={() => setAppLanguage("en")} className={appLanguage === "en" ? "rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950" : "rounded-full bg-white/8 px-5 py-3 text-sm text-white/74"}>
                {t(appLanguage, "english")}
              </button>
              <button onClick={() => setAppLanguage("sw")} className={appLanguage === "sw" ? "rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950" : "rounded-full bg-white/8 px-5 py-3 text-sm text-white/74"}>
                {t(appLanguage, "swahili")}
              </button>
            </div>
          </div>

          <div>
            <div className="mb-3 text-[17px] font-medium text-white">Auto captions</div>
            <div className="flex flex-wrap gap-3">
              {([
                { value: "off", label: "Off" },
                { value: "en", label: "English" },
                { value: "sw", label: "Swahili" },
              ] as const).map((option) => (
                <button
                  key={option.value}
                  onClick={() => setAutoCaptionLanguage(option.value)}
                  className={autoCaptionLanguage === option.value ? "rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950" : "rounded-full bg-white/8 px-5 py-3 text-sm text-white/74"}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <p className="mt-3 text-[12px] leading-5 text-white/40">Auto-generated captions are saved as a preference. Direct generation depends on stream/player support for each source.</p>
          </div>
        </GlassCard>

        {settingsGroups.map((group) => (
          <div key={group.title}>
            <h3 className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-foreground/25">{group.title}</h3>
            <div className="overflow-hidden rounded-2xl glass-heavy divide-y divide-white/[0.04]">
              {group.items.map((item) => (
                item.onClick ? (
                  <button
                    key={item.label}
                    onClick={item.onClick}
                    className="w-full text-left transition-all hover:bg-white/[0.04] active:bg-white/[0.06]"
                  >
                    <GlassSettingsRow
                      icon={<item.icon className={item.destructive ? "h-5 w-5 text-red-400/50" : "h-5 w-5 text-foreground/30"} />}
                      label={item.label}
                      description={item.subtitle}
                      endSlot={<>{item.loading && <Loader2 className="h-4 w-4 animate-spin text-primary" />}{item.chevron ? <ChevronRight className="h-4 w-4 shrink-0 text-foreground/15" /> : null}</>}
                    />
                  </button>
                ) : (
                  <GlassSettingsRow
                    key={item.label}
                    icon={<item.icon className={item.destructive ? "h-5 w-5 text-red-400/50" : "h-5 w-5 text-foreground/30"} />}
                    label={item.label}
                    description={item.subtitle}
                    endSlot={item.action}
                  />
                )
              ))}
            </div>
          </div>
        ))}

        <div className="mt-2 flex flex-col items-center gap-2 py-6">
          <div className="flex items-baseline gap-0.5">
            <span className="text-xs font-bold text-foreground/15">SPACE</span>
            <span className="align-super text-[7px] text-foreground/10">{"®"}</span>
            <span className="ml-1 text-[8px] uppercase tracking-[0.15em] text-foreground/10">TV</span>
          </div>
          <span className="text-[10px] text-foreground/10">Version 1.4.0</span>
        </div>
      </div>

      <GlassModal open={showAboutDialog} onClose={() => setShowAboutDialog(false)} align="center" className="max-w-lg rounded-[32px] p-0">
        <div className="px-6 py-6">
          <div className="mb-2 text-[11px] uppercase tracking-[0.24em] text-white/38">About Us</div>
          <p className="text-base leading-7 text-white/86">
            My name is Brian Shipella from Tanzania. big fan of entertainment & movies ! welcome to my first app, there is a saying that "Be ashamed to die until you have won some victory for humanity." this is SpaceTV and app dedicated to your personal space and relaxation
          </p>
          <div className="mt-6 flex justify-end">
            <GlassButton onClick={() => setShowAboutDialog(false)} variant="primary" className="px-5 py-2.5">
              Close
            </GlassButton>
          </div>
        </div>
      </GlassModal>
    </div>
  )
}
