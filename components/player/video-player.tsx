"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import Hls from "hls.js"
import type { Channel } from "@/lib/m3u-parser"
import { usePlayerStore } from "@/store/use-player-store"
import {
  X,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  SkipForward,
  SkipBack,
  Heart,
  Loader2,
  Radio,
  AlertCircle,
  Cast,
  Settings,
  Subtitles,
} from "lucide-react"

interface VideoPlayerProps {
  channel: Channel
  onClose: () => void
  onNextChannel?: () => void
  onPrevChannel?: () => void
}

export function VideoPlayer({ channel, onClose, onNextChannel, onPrevChannel }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const hlsRef = useRef<Hls | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const controlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [showControls, setShowControls] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [castPrompt, setCastPrompt] = useState(false)
  const [showSubtitleMenu, setShowSubtitleMenu] = useState(false)
  const [availableSubtitles, setAvailableSubtitles] = useState<{ label: string; lang: string; url?: string }[]>([])
  const [activeSubtitle, setActiveSubtitle] = useState<string | null>(null)
  const [showChannelsDock, setShowChannelsDock] = useState(false)

  const {
    isPlaying,
    setIsPlaying,
    isMuted,
    setIsMuted,
    isBuffering,
    setIsBuffering,
    isFullscreen,
    setIsFullscreen,
    toggleFavorite,
    favorites,
    isCasting,
    setIsCasting,
    setCastDeviceName,
  } = usePlayerStore()

  const isFav = favorites.includes(channel.id)

  const hideControlsAfterDelay = useCallback(() => {
    if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current)
    controlsTimerRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false)
    }, 3500)
  }, [isPlaying])

  const handleContainerClick = useCallback(() => {
    setShowControls(true)
    hideControlsAfterDelay()
  }, [hideControlsAfterDelay])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    setError(null)
    setIsBuffering(true)
    setAvailableSubtitles([])
    setActiveSubtitle(null)

    // Auto-rotate to landscape
    const rotateToLandscape = async () => {
      if (typeof window !== "undefined" && "screen" in window) {
        try {
          await (screen.orientation as any).lock("landscape")
        } catch {
          // Lock not supported, try alternative
        }
      }
    }
    rotateToLandscape()

    const destroyHls = () => {
      if (hlsRef.current) { hlsRef.current.destroy(); hlsRef.current = null }
    }

    if (Hls.isSupported()) {
      destroyHls()
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 90,
      })
      hlsRef.current = hls
      hls.loadSource(channel.url)
      hls.attachMedia(video)

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => setIsPlaying(false))
      })

      // Detect subtitles/captions
      hls.on(Hls.Events.FRAG_LOADED, (_event, data) => {
        if (data.frag.type === "subtitle") {
          const track = hls.subtitleTrack
          if (track >= 0 && hls.subtitleTracks) {
            const tracks = hls.subtitleTracks
            const subtitles = tracks.map((t, i) => ({
              label: t.name || t.lang || `Subtitle ${i + 1}`,
              lang: t.lang || "unknown",
              url: t.url,
            }))
            setAvailableSubtitles(subtitles)
          }
        }
      })

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              setError("Network error - check your connection")
              hls.startLoad()
              break
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError()
              break
            default:
              setError("Stream unavailable")
              destroyHls()
              break
          }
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
      // Exit landscape on close
      if (typeof window !== "undefined" && "screen" in window) {
        try {
          (screen.orientation as any).unlock()
        } catch { /* ignore */ }
      }
    }
  }, [channel.url, setIsBuffering, setIsPlaying])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const onPlay = () => setIsPlaying(true)
    const onPause = () => setIsPlaying(false)
    const onWaiting = () => setIsBuffering(true)
    const onPlaying = () => { setIsBuffering(false); hideControlsAfterDelay() }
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
  }, [setIsPlaying, setIsBuffering, hideControlsAfterDelay])

  const togglePlay = () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) video.play(); else video.pause()
  }

  const toggleMute = () => {
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    setIsMuted(video.muted)
  }

  const toggleFullscreen = async () => {
    const container = containerRef.current
    if (!container) return
    try {
      if (!document.fullscreenElement) {
        await container.requestFullscreen()
        setIsFullscreen(true)
      } else {
        await document.exitFullscreen()
        setIsFullscreen(false)
      }
    } catch { /* Fullscreen not supported */ }
  }

  const handleCast = () => {
    setCastPrompt(true)
    // Web Cast API integration
    if (typeof window !== "undefined" && "chrome" in window && (window as any).chrome?.cast) {
      const castContext = (window as any).cast?.framework?.CastContext?.getInstance()
      if (castContext) {
        castContext.requestSession().then(() => {
          setIsCasting(true)
          setCastDeviceName("Smart TV")
          setCastPrompt(false)
        }).catch(() => setCastPrompt(false))
      }
    }
    // Fallback: show prompt for 3s
    setTimeout(() => setCastPrompt(false), 3000)
  }

  const GlassButton = ({ onClick, label, children, size = "md" }: {
    onClick: (e: React.MouseEvent) => void; label: string; children: React.ReactNode; size?: "sm" | "md" | "lg"
  }) => (
    <button
      onClick={onClick}
      className={`flex ${size === "sm" ? "h-10 w-10" : size === "lg" ? "h-16 w-16" : "h-12 w-12"} items-center justify-center rounded-full transition-all active:scale-90`}
      style={{
        background: "rgba(255, 255, 255, 0.08)",
        border: "1px solid rgba(255, 255, 255, 0.12)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
      }}
      aria-label={label}
    >
      {children}
    </button>
  )

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 flex flex-col bg-black"
      onClick={handleContainerClick}
    >
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full object-contain"
        playsInline autoPlay muted={isMuted}
      />

      {isBuffering && !error && (
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-10 w-10 animate-spin text-white/40" />
            <span className="text-xs text-white/30">Buffering...</span>
          </div>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 flex items-center justify-center z-10">
          <div className="flex flex-col items-center gap-3 px-8 text-center">
            <AlertCircle className="h-10 w-10 text-red-400/60" />
            <p className="text-sm text-white/50">{error}</p>
            <button
              onClick={(e) => { e.stopPropagation(); onClose() }}
              className="rounded-full px-5 py-2 text-xs font-medium text-white/70"
              style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", backdropFilter: "blur(20px)" }}
            >
              Go Back
            </button>
          </div>
        </div>
      )}

      {/* Cast prompt */}
      {castPrompt && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-30 px-5 py-3 rounded-2xl glass-heavy animate-float-in">
          <div className="flex items-center gap-3">
            <Cast className="w-5 h-5 text-primary" />
            <div>
              <p className="text-sm font-medium text-white">Looking for devices...</p>
              <p className="text-[10px] text-white/40">Chromecast, AirPlay, DLNA</p>
            </div>
          </div>
        </div>
      )}

      {/* Controls */}
      <div
        className={`absolute inset-0 z-20 flex flex-col justify-between transition-opacity duration-300 ${
          showControls ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        style={{
          background: "linear-gradient(to bottom, rgba(0,0,0,0.6) 0%, transparent 25%, transparent 75%, rgba(0,0,0,0.7) 100%)",
        }}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 pt-5 safe-area-top">
          <GlassButton onClick={(e) => { e.stopPropagation(); onClose() }} label="Close" size="sm">
            <X className="h-5 w-5 text-white" />
          </GlassButton>
          <div className="flex items-center gap-2 max-w-[50%]">
            {channel.logo && (
              <img src={channel.logo} alt="" className="h-6 w-6 rounded object-contain" crossOrigin="anonymous" />
            )}
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">{channel.name}</p>
              <div className="flex items-center gap-1.5">
                <div className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                <span className="text-[10px] text-white/50">LIVE</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <GlassButton onClick={(e) => { e.stopPropagation(); handleCast() }} label="Cast" size="sm">
              <Cast className={`h-4 w-4 ${isCasting ? "text-primary" : "text-white"}`} />
            </GlassButton>
            <GlassButton onClick={(e) => { e.stopPropagation(); toggleFavorite(channel.id) }} label={isFav ? "Unfavorite" : "Favorite"} size="sm">
              <Heart className={`h-4 w-4 ${isFav ? "fill-red-400 text-red-400" : "text-white"}`} />
            </GlassButton>
          </div>
        </div>

        {/* Center controls */}
        <div className="flex items-center justify-center gap-8">
          {onPrevChannel && (
            <GlassButton onClick={(e) => { e.stopPropagation(); onPrevChannel() }} label="Previous">
              <SkipBack className="h-5 w-5 text-white" />
            </GlassButton>
          )}
          <GlassButton onClick={(e) => { e.stopPropagation(); togglePlay() }} label={isPlaying ? "Pause" : "Play"} size="lg">
            {isPlaying ? (
              <Pause className="h-7 w-7 text-white fill-white" />
            ) : (
              <Play className="h-7 w-7 text-white fill-white ml-1" />
            )}
          </GlassButton>
          {onNextChannel && (
            <GlassButton onClick={(e) => { e.stopPropagation(); onNextChannel() }} label="Next">
              <SkipForward className="h-5 w-5 text-white" />
            </GlassButton>
          )}
        </div>

        {/* Bottom bar */}
        <div className="flex items-center justify-between px-5 pb-5 safe-area-bottom">
          <div className="flex items-center gap-2">
            <GlassButton onClick={(e) => { e.stopPropagation(); toggleMute() }} label={isMuted ? "Unmute" : "Mute"} size="sm">
              {isMuted ? <VolumeX className="h-5 w-5 text-white" /> : <Volume2 className="h-5 w-5 text-white" />}
            </GlassButton>
            
            {availableSubtitles.length > 0 && (
              <div className="relative">
                <GlassButton onClick={(e) => { e.stopPropagation(); setShowSubtitleMenu(!showSubtitleMenu) }} label="Subtitles" size="sm">
                  <Subtitles className={`h-5 w-5 ${activeSubtitle ? "text-primary" : "text-white"}`} />
                </GlassButton>
                {showSubtitleMenu && (
                  <div className="absolute bottom-full mb-2 left-0 w-48 py-2 rounded-xl" style={{ background: "rgba(0,0,0,0.9)", backdropFilter: "blur(20px)" }}>
                    <button
                      onClick={(e) => { e.stopPropagation(); setActiveSubtitle(null); setShowSubtitleMenu(false) }}
                      className={`w-full px-4 py-2 text-left text-sm ${!activeSubtitle ? "text-primary" : "text-white/70"}`}
                    >
                      Off
                    </button>
                    {availableSubtitles.map((sub, i) => (
                      <button
                        key={i}
                        onClick={(e) => { 
                          e.stopPropagation()
                          setActiveSubtitle(sub.lang)
                          setShowSubtitleMenu(false)
                        }}
                        className={`w-full px-4 py-2 text-left text-sm ${activeSubtitle === sub.lang ? "text-primary" : "text-white/70"}`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            onClick={(e) => { e.stopPropagation(); setShowChannelsDock(!showChannelsDock) }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full"
            style={{
              background: showChannelsDock ? "rgba(139, 92, 246, 0.3)" : "rgba(255,255,255,0.06)",
              border: `1px solid ${showChannelsDock ? "rgba(139, 92, 246, 0.5)" : "rgba(255,255,255,0.08)"}`,
            }}
          >
            <Radio className={`h-3 w-3 ${showChannelsDock ? "text-primary" : "text-white/40"}`} />
            <span className="text-[10px] font-medium tracking-wider uppercase">Channels</span>
          </button>

          <GlassButton onClick={(e) => { e.stopPropagation(); toggleFullscreen() }} label={isFullscreen ? "Exit fullscreen" : "Fullscreen"} size="sm">
            {isFullscreen ? <Minimize className="h-5 w-5 text-white" /> : <Maximize className="h-5 w-5 text-white" />}
          </GlassButton>
        </div>

        {/* Channels Dock */}
        {showChannelsDock && (
          <div className="absolute bottom-0 left-0 right-0 h-48 z-30" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.8) 70%, transparent 100%)" }}>
            <div className="flex items-center justify-between px-5 py-2 border-b border-white/10">
              <span className="text-xs font-medium text-white/60">IPTV Channels</span>
              <button onClick={(e) => { e.stopPropagation(); setShowChannelsDock(false) }} className="text-white/40 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
