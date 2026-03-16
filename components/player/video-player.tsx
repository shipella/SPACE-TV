"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import Hls from "hls.js"
import type { Channel } from "@/lib/m3u-parser"
import { loadEpgEntries, type EpgEntry } from "@/lib/epg"
import { usePlayerStore } from "@/store/use-player-store"
import { useProfileStore } from "@/store/use-profile-store"
import { enterPlayerImmersive, exitPlayerImmersive, lockPlayerLandscape, unlockPlayerOrientation } from "@/lib/player-orientation"
import { GlassButton, GlassIconButton } from "@/components/ui/liquid-glass"
import {
  AlertCircle,
  Heart,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  Play,
  Radio,
  CalendarDays,
  Settings,
  SkipBack,
  SkipForward,
  Subtitles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react"

interface VideoPlayerProps {
  channel: Channel
  onClose: () => void
  onSelectChannel?: (channel: Channel) => void
  onNextChannel?: () => void
  onPrevChannel?: () => void
}

interface SubtitleOption {
  index: number
  label: string
  lang: string
}

interface QualityOption {
  label: string
  level: number
}

export function VideoPlayer({ channel, onClose, onSelectChannel, onNextChannel, onPrevChannel }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const hlsRef = useRef<Hls | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const controlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [showControls, setShowControls] = useState(true)
  const [showSettings, setShowSettings] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [availableSubtitles, setAvailableSubtitles] = useState<SubtitleOption[]>([])
  const [activeSubtitle, setActiveSubtitle] = useState<number>(-1)
  const [availableQualities, setAvailableQualities] = useState<QualityOption[]>([{ label: "Auto", level: -1 }])
  const [selectedQuality, setSelectedQuality] = useState<number>(-1)
  const [showChannelsDock, setShowChannelsDock] = useState(false)
  const [showVolumeSlider, setShowVolumeSlider] = useState(false)
  const [showEpg, setShowEpg] = useState(false)
  const [epgLoading, setEpgLoading] = useState(false)
  const [epgEntries, setEpgEntries] = useState<EpgEntry[]>([])
  const activeProfile = useProfileStore((state) => state.getActiveProfile())

  const {
    isPlaying,
    setIsPlaying,
    isMuted,
    setIsMuted,
    isBuffering,
    setIsBuffering,
    isFullscreen,
    setIsFullscreen,
    volume,
    setVolume,
    toggleFavorite,
    favorites,
    playlist,
    bufferSize,
    streamReconnectEnabled,
  } = usePlayerStore()

  const isFav = favorites.includes(channel.id)
  const streamBadge = useMemo(() => {
    if (channel.streamStatus === "offline") {
      return { text: "OFFLINE", dot: "bg-zinc-500" }
    }
    if (channel.streamStatus === "live") {
      return { text: "LIVE", dot: "bg-red-500" }
    }
    return { text: "CHECKING", dot: "bg-amber-300" }
  }, [channel.streamStatus])
  const playlistChannels = useMemo(() => playlist?.channels || [], [playlist])
  const currentIndex = useMemo(() => playlistChannels.findIndex((item) => item.id === channel.id), [channel.id, playlistChannels])
  const channelEpgEntries = useMemo(() => {
    const identifiers = [channel.tvgId, channel.tvgName, channel.name].filter(Boolean).map((value) => String(value).toLowerCase())
    return epgEntries.filter((entry) => identifiers.some((value) => entry.channelName.toLowerCase().includes(value) || value.includes(entry.channelName.toLowerCase()))).slice(0, 15)
  }, [channel, epgEntries])
  const upcomingChannels = useMemo(() => {
    if (currentIndex < 0) return playlistChannels.slice(0, 12)
    return playlistChannels.slice(currentIndex, currentIndex + 12)
  }, [currentIndex, playlistChannels])

  const hideControlsAfterDelay = useCallback(() => {
    if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current)
    controlsTimerRef.current = setTimeout(() => {
      if (isPlaying) {
        setShowControls(false)
        setShowVolumeSlider(false)
      }
    }, 3500)
  }, [isPlaying])

  const handleContainerClick = useCallback(() => {
    setShowVolumeSlider(false)
    setShowControls(true)
    hideControlsAfterDelay()
  }, [hideControlsAfterDelay])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    setError(null)
    setIsBuffering(true)
    setAvailableSubtitles([])
    setAvailableQualities([{ label: "Auto", level: -1 }])
    setSelectedQuality(-1)
    setActiveSubtitle(-1)
    void lockPlayerLandscape()
    void enterPlayerImmersive()
    video.volume = volume
    video.muted = isMuted || volume === 0

    const destroyHls = () => {
      if (hlsRef.current) {
        hlsRef.current.destroy()
        hlsRef.current = null
      }
    }

    if (Hls.isSupported()) {
      destroyHls()

      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: Math.max(30, bufferSize),
        maxBufferLength: Math.max(15, bufferSize),
        fragLoadingMaxRetry: streamReconnectEnabled ? 6 : 1,
        levelLoadingMaxRetry: streamReconnectEnabled ? 6 : 1,
        manifestLoadingMaxRetry: streamReconnectEnabled ? 4 : 1,
      })

      hlsRef.current = hls
      hls.loadSource(channel.url)
      hls.attachMedia(video)

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        const qualities = [
          { label: "Auto", level: -1 },
          ...hls.levels.map((level, index) => ({
            label: level.height ? `${level.height}p` : `${Math.round(level.bitrate / 1000)} kbps`,
            level: index,
          })),
        ]
        const subtitles = hls.subtitleTracks.map((track, index) => ({
          index,
          label: track.name || track.lang || `Subtitle ${index + 1}`,
          lang: track.lang || "unknown",
        }))

        setAvailableQualities(qualities)
        setAvailableSubtitles(subtitles)
        video.play().catch(() => setIsPlaying(false))
      })

      hls.on(Hls.Events.SUBTITLE_TRACK_SWITCH, (_event, data) => {
        setActiveSubtitle(typeof data.id === "number" ? data.id : -1)
      })

      hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
        setSelectedQuality(typeof data.level === "number" ? data.level : -1)
      })

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return

        switch (data.type) {
          case Hls.ErrorTypes.NETWORK_ERROR:
            setError("Network error - check your connection")
            if (streamReconnectEnabled) {
              hls.startLoad()
            } else {
              destroyHls()
            }
            break
          case Hls.ErrorTypes.MEDIA_ERROR:
            hls.recoverMediaError()
            break
          default:
            setError("Stream unavailable")
            destroyHls()
            break
        }
      })
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = channel.url
      video.addEventListener("loadedmetadata", () => {
        video.play().catch(() => setIsPlaying(false))
      })
    } else {
      setError("HLS not supported on this device")
    }

    return () => {
      destroyHls()
      if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current)
      void exitPlayerImmersive()
      void unlockPlayerOrientation()
    }
  }, [bufferSize, channel.url, setIsBuffering, setIsPlaying, streamReconnectEnabled])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    video.volume = volume
    video.muted = isMuted || volume === 0
  }, [isMuted, volume])

  useEffect(() => {
    const video = videoRef.current
    if (!video || typeof navigator === "undefined" || !("mediaSession" in navigator)) return

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: channel.name,
        artist: channel.group || "Live TV",
      })
      navigator.mediaSession.setActionHandler("play", () => {
        void video.play()
      })
      navigator.mediaSession.setActionHandler("pause", () => {
        video.pause()
      })
      navigator.mediaSession.setActionHandler("stop", () => {
        video.pause()
      })
    } catch {
      // ignore unsupported handlers
    }

    return () => {
      try {
        navigator.mediaSession.setActionHandler("play", null)
        navigator.mediaSession.setActionHandler("pause", null)
        navigator.mediaSession.setActionHandler("stop", null)
      } catch {
        // ignore
      }
    }
  }, [channel.group, channel.name])

  useEffect(() => {
    if (showSettings || showChannelsDock) {
      setShowVolumeSlider(false)
    }
  }, [showChannelsDock, showSettings])

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
      void enterPlayerImmersive()
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange)
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange)
  }, [setIsFullscreen])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const onPlay = () => setIsPlaying(true)
    const onPause = () => setIsPlaying(false)
    const onWaiting = () => setIsBuffering(true)
    const onPlaying = () => {
      setIsBuffering(false)
      hideControlsAfterDelay()
    }

    video.addEventListener("play", onPlay)
    video.addEventListener("pause", onPause)
    video.addEventListener("waiting", onWaiting)
    video.addEventListener("playing", onPlaying)

    return () => {
      video.removeEventListener("play", onPlay)
      video.removeEventListener("pause", onPause)
      video.removeEventListener("waiting", onWaiting)
      video.removeEventListener("playing", onPlaying)
    }
  }, [hideControlsAfterDelay, setIsBuffering, setIsPlaying])

  const togglePlay = () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) video.play()
    else video.pause()
  }

  const toggleVolumeSlider = () => {
    setShowVolumeSlider((current) => !current)
    setShowSettings(false)
    setShowChannelsDock(false)
  }

  const handleVolumeChange = (value: number) => {
    const video = videoRef.current
    const nextVolume = Math.max(0, Math.min(1, value))
    if (!video) return

    video.volume = nextVolume
    video.muted = nextVolume === 0
    setVolume(nextVolume)
    setIsMuted(nextVolume === 0)
  }

  const toggleFullscreen = async () => {
    const container = containerRef.current
    if (!container) return

    try {
      if (!document.fullscreenElement) {
        await container.requestFullscreen()
        setIsFullscreen(true)
        void enterPlayerImmersive()
      } else {
        await document.exitFullscreen()
        setIsFullscreen(false)
        void enterPlayerImmersive()
      }
    } catch {
      // ignore
    }
  }

  const handleSubtitleChange = (trackIndex: number) => {
    const hls = hlsRef.current
    if (!hls) return
    hls.subtitleTrack = trackIndex
    setActiveSubtitle(trackIndex)
  }

  const handleQualityChange = (level: number) => {
    const hls = hlsRef.current
    if (!hls) return
    hls.currentLevel = level
    setSelectedQuality(level)
  }

  const handleOpenEpg = async () => {
    setShowEpg(true)
    if (epgEntries.length > 0) return
    setEpgLoading(true)
    try {
      setEpgEntries(await loadEpgEntries(activeProfile, playlistChannels))
    } catch {
      setEpgEntries([])
    } finally {
      setEpgLoading(false)
    }
  }

  return (
    <div ref={containerRef} className="fixed inset-0 z-50 flex flex-col bg-black" onClick={handleContainerClick}>
      <video ref={videoRef} className="absolute inset-0 h-full w-full object-contain" playsInline autoPlay muted={isMuted} />

      {isBuffering && !error && (
        <div className="absolute inset-0 z-10 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-10 w-10 animate-spin text-white/40" />
            <span className="text-xs text-white/30">Buffering...</span>
          </div>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 z-10 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3 px-8 text-center">
            <AlertCircle className="h-10 w-10 text-red-400/60" />
            <p className="text-sm text-white/50">{error}</p>
            <button
              onClick={(event) => {
                event.stopPropagation()
                onClose()
              }}
              className="rounded-full px-5 py-2 text-xs font-medium text-white/70"
              style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", backdropFilter: "blur(20px)" }}
            >
              Go Back
            </button>
          </div>
        </div>
      )}

      <div
        className={`absolute inset-0 z-20 flex flex-col justify-between transition-opacity duration-300 ${showControls ? "opacity-100" : "pointer-events-none opacity-0"}`}
        style={{ background: "linear-gradient(to bottom, rgba(0,0,0,0.6) 0%, transparent 25%, transparent 75%, rgba(0,0,0,0.7) 100%)" }}
      >
        <div className="flex items-center justify-between px-5 pt-5 safe-area-top">
          <GlassIconButton onClick={(event) => { event.stopPropagation(); onClose() }} aria-label="Close" size="sm">
            <X className="h-5 w-5 text-white" />
          </GlassIconButton>
          <div className="flex max-w-[50%] items-center gap-2">
            {channel.logo && <img src={channel.logo} alt="" className="h-6 w-6 rounded object-contain" crossOrigin="anonymous" />}
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">{channel.name}</p>
              <div className="flex items-center gap-1.5">
                <div className={`h-1.5 w-1.5 rounded-full ${streamBadge.dot} ${streamBadge.text === "LIVE" ? "animate-pulse" : ""}`} />
                <span className="text-[10px] text-white/50">{streamBadge.text}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <GlassIconButton onClick={(event) => { event.stopPropagation(); toggleFavorite(channel.id) }} aria-label={isFav ? "Unfavorite" : "Favorite"} size="sm">
              <Heart className={`h-4 w-4 ${isFav ? "fill-red-400 text-red-400" : "text-white"}`} />
            </GlassIconButton>
          </div>
        </div>

        <div className="mb-6 flex items-center justify-center gap-8">
          {onPrevChannel && (
            <button onClick={(event) => { event.stopPropagation(); onPrevChannel() }} className="flex h-12 w-12 items-center justify-center rounded-full bg-white/8 text-white">
              <SkipBack className="h-5 w-5 text-white" />
            </button>
          )}
          <GlassIconButton onClick={(event) => { event.stopPropagation(); togglePlay() }} aria-label={isPlaying ? "Pause" : "Play"} size="lg" className="shadow-[0_0_30px_rgba(210,248,255,0.18)]">
            {isPlaying ? <Pause className="h-7 w-7 fill-white text-white" /> : <Play className="ml-1 h-7 w-7 fill-white text-white" />}
          </GlassIconButton>
          {onNextChannel && (
            <button onClick={(event) => { event.stopPropagation(); onNextChannel() }} className="flex h-12 w-12 items-center justify-center rounded-full bg-white/8 text-white">
              <SkipForward className="h-5 w-5 text-white" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between px-5 pb-5 safe-area-bottom">
          <div className="flex items-center gap-2">
            <GlassIconButton onClick={(event) => { event.stopPropagation(); toggleVolumeSlider() }} aria-label="Volume" size="sm">
              {isMuted || volume === 0 ? <VolumeX className="h-5 w-5 text-white" /> : <Volume2 className="h-5 w-5 text-white" />}
            </GlassIconButton>
            <GlassIconButton onClick={(event) => { event.stopPropagation(); void handleOpenEpg() }} aria-label="EPG" size="sm">
              <CalendarDays className="h-5 w-5 text-white" />
            </GlassIconButton>
            <GlassIconButton onClick={(event) => { event.stopPropagation(); setShowSettings((value) => !value) }} aria-label="IPTV settings" size="sm">
              <Settings className="h-5 w-5 text-white" />
            </GlassIconButton>
          </div>

          <button
            onClick={(event) => {
              event.stopPropagation()
              setShowChannelsDock(!showChannelsDock)
            }}
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5"
            style={{
              background: showChannelsDock ? "rgba(139, 92, 246, 0.3)" : "rgba(255,255,255,0.06)",
              border: `1px solid ${showChannelsDock ? "rgba(139, 92, 246, 0.5)" : "rgba(255,255,255,0.08)"}`,
            }}
          >
            <Radio className={`h-3 w-3 ${showChannelsDock ? "text-primary" : "text-white/40"}`} />
            <span className="text-[10px] font-medium uppercase tracking-wider">Channels</span>
          </button>

          <GlassIconButton onClick={(event) => { event.stopPropagation(); toggleFullscreen() }} aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"} size="sm">
            {isFullscreen ? <Minimize className="h-5 w-5 text-white" /> : <Maximize className="h-5 w-5 text-white" />}
          </GlassIconButton>
        </div>

        <AnimatePresence>
        {showVolumeSlider && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98, filter: "blur(12px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 12, scale: 0.98, filter: "blur(8px)" }}
            className="absolute bottom-24 left-5 z-30 min-w-[220px] rounded-[26px] border border-white/14 bg-[linear-gradient(180deg,rgba(255,255,255,0.14),rgba(255,255,255,0.04))] px-4 py-3 shadow-[0_20px_60px_rgba(0,0,0,0.38)] backdrop-blur-[28px]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.24em] text-white/48">
              <span>Volume</span>
              <span>{Math.round((isMuted ? 0 : volume) * 100)}%</span>
            </div>
            <div className="flex items-center gap-3">
              {isMuted || volume === 0 ? <VolumeX className="h-4 w-4 text-white/76" /> : <Volume2 className="h-4 w-4 text-white/76" />}
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={(event) => handleVolumeChange(Number(event.target.value))}
                className="glass-slider w-full"
                aria-label="Volume"
              />
            </div>
          </motion.div>
        )}
        </AnimatePresence>

        {showSettings && (
          <div className="absolute bottom-24 right-5 z-30 w-[260px] rounded-[24px] bg-black/82 p-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.32)] backdrop-blur-md">
            <div className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-white/38">IPTV Options</div>

            <div className="mb-4">
              <div className="mb-2 flex items-center gap-2 text-sm text-white/72">
                <Subtitles className="h-4 w-4" />
                Subtitles
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => handleSubtitleChange(-1)} className={activeSubtitle === -1 ? "rounded-full bg-white px-3 py-2 text-xs font-semibold text-slate-950" : "rounded-full bg-white/8 px-3 py-2 text-xs text-white/72"}>
                  Off
                </button>
                {availableSubtitles.map((subtitle) => (
                  <GlassButton
                    key={subtitle.index}
                    onClick={() => handleSubtitleChange(subtitle.index)}
                    variant={activeSubtitle === subtitle.index ? "primary" : "ghost"}
                    className="px-3 py-2 text-xs"
                  >
                    {subtitle.label}
                  </GlassButton>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 text-sm text-white/72">Stream quality</div>
              <div className="flex flex-wrap gap-2">
                {availableQualities.map((quality) => (
                  <GlassButton
                    key={quality.level}
                    onClick={() => handleQualityChange(quality.level)}
                    variant={selectedQuality === quality.level ? "primary" : "ghost"}
                    className="px-3 py-2 text-xs"
                  >
                    {quality.label}
                  </GlassButton>
                ))}
              </div>
            </div>
          </div>
        )}

        {showChannelsDock && (
          <div className="absolute bottom-4 left-4 right-4 z-30 h-52 rounded-[24px] bg-black/80 p-0 shadow-[0_20px_50px_rgba(0,0,0,0.32)] backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-2">
              <span className="text-xs font-medium text-white/60">IPTV Channels</span>
              <GlassIconButton onClick={(event) => { event.stopPropagation(); setShowChannelsDock(false) }} size="sm" className="h-8 w-8 text-white/40 hover:text-white">
                <X className="h-4 w-4" />
              </GlassIconButton>
            </div>
            <div className="scrollbar-none flex h-[calc(100%-41px)] flex-col gap-2 overflow-y-auto px-4 py-3">
              {upcomingChannels.map((playlistChannel, index) => {
                const isCurrent = playlistChannel.id === channel.id
                return (
                  <button
                    key={playlistChannel.id}
                    onClick={(event) => {
                      event.stopPropagation()
                      onSelectChannel?.(playlistChannel)
                      setShowChannelsDock(false)
                    }}
                    className={isCurrent ? "flex items-center gap-3 rounded-2xl bg-white/[0.08] px-3 py-2.5 text-left" : "flex items-center gap-3 rounded-2xl bg-white/[0.04] px-3 py-2.5 text-left"}
                  >
                    <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/34">{currentIndex >= 0 ? currentIndex + index + 1 : index + 1}</div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-white">{playlistChannel.name}</div>
                      <div className="flex items-center gap-2 pt-1 text-[11px] uppercase tracking-[0.18em] text-white/40">
                        <span className={playlistChannel.streamStatus === "offline" ? "h-1.5 w-1.5 rounded-full bg-zinc-500" : playlistChannel.streamStatus === "live" ? "h-1.5 w-1.5 rounded-full bg-emerald-400" : "h-1.5 w-1.5 rounded-full bg-amber-300"} />
                        <span className="truncate">{playlistChannel.group || "Channel"}</span>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {showEpg && (
          <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/50 backdrop-blur-sm" onClick={(event) => { event.stopPropagation(); setShowEpg(false) }}>
            <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} className="max-h-[78vh] w-full max-w-2xl overflow-hidden rounded-t-[30px] bg-[#0a1018]/96" onClick={(event) => event.stopPropagation()}>
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <div>
                  <div className="text-[11px] uppercase tracking-[0.2em] text-white/40">Guide</div>
                  <div className="text-lg font-semibold text-white">{channel.name} EPG</div>
                </div>
                <GlassIconButton onClick={() => setShowEpg(false)} size="sm">
                  <X className="h-4 w-4 text-white" />
                </GlassIconButton>
              </div>
              <div className="max-h-[64vh] overflow-y-auto px-4 py-4">
                {epgLoading ? (
                  <div className="flex items-center gap-2 text-sm text-white/56"><Loader2 className="h-4 w-4 animate-spin" /> Loading EPG...</div>
                ) : channelEpgEntries.length === 0 ? (
                  <div className="text-sm text-white/56">No upcoming programs found for this channel.</div>
                ) : (
                  <div className="space-y-3">
                    {channelEpgEntries.map((entry) => (
                      <div key={entry.id} className="grid grid-cols-[120px_minmax(0,1fr)_120px] overflow-hidden rounded-[20px] border border-white/8 bg-white/[0.04]">
                        <div className="flex items-center justify-center border-r border-white/8 px-3 py-4 text-sm font-semibold text-white/82">{channel.name}</div>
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
            </motion.div>
          </div>
        )}
      </div>
    </div>
  )
}
