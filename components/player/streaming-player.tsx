"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { usePlayerStore } from "@/store/use-player-store"
import {
  getMovieStreamUrl,
  getTVStreamUrl,
  type WatchItem,
} from "@/lib/streaming"
import { supabase } from "@/lib/supabase"
import {
  X,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Settings,
  RotateCcw,
  ChevronDown,
  PictureInPicture,
  Loader2,
  MonitorPlay,
  Users,
} from "lucide-react"

interface StreamingPlayerProps {
  watchItem: WatchItem
  initialTime?: number
  onClose: () => void
  onNextEpisode?: () => void
  onStartWatchParty?: () => void
  isHost?: boolean
}

export function StreamingPlayer({
  watchItem,
  initialTime = 0,
  onClose,
  onNextEpisode,
  onStartWatchParty,
  isHost = false,
}: StreamingPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [showControls, setShowControls] = useState(true)
  const [currentTime, setCurrentTime] = useState(initialTime)
  const [duration, setDuration] = useState(0)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [showSettings, setShowSettings] = useState(false)
  const [showQualityMenu, setShowQualityMenu] = useState(false)
  const [quality, setQuality] = useState<"auto" | "1080p" | "720p" | "480p">("auto")
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const progressUpdateIntervalRef = useRef<NodeJS.Timeout | null>(null)

  const streamUrl = watchItem.mediaType === "movie"
    ? getMovieStreamUrl(watchItem.tmdbId)
    : getTVStreamUrl(watchItem.tmdbId, watchItem.season || 1, watchItem.episode || 1)

  const handleLoad = useCallback(() => {
    setIsLoading(false)
  }, [])

  useEffect(() => {
    if (!isLoading) {
      progressUpdateIntervalRef.current = setInterval(() => {
        saveProgress()
      }, 10000)
    }
    return () => {
      if (progressUpdateIntervalRef.current) {
        clearInterval(progressUpdateIntervalRef.current)
      }
    }
  }, [isLoading, currentTime])

  const saveProgress = useCallback(async () => {
    try {
      const userId = localStorage.getItem("spacetv_user_id")
      if (!userId) return

      await supabase.from("watch_history").upsert({
        user_id: userId,
        tmdb_id: watchItem.tmdbId,
        media_type: watchItem.mediaType,
        progress_seconds: currentTime,
        duration: duration || 0,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: "user_id,tmdb_id,media_type",
      })
    } catch (err) {
      console.error("Failed to save progress:", err)
    }
  }, [watchItem, currentTime, duration])

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }
    document.addEventListener("fullscreenchange", handleFullscreenChange)
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange)
  }, [])

  const handleMouseMove = useCallback(() => {
    setShowControls(true)
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current)
    }
    controlsTimeoutRef.current = setTimeout(() => {
      if (!showSettings && !showQualityMenu) {
        setShowControls(false)
      }
    }, 3000)
  }, [showSettings, showQualityMenu])

  const toggleFullscreen = useCallback(async () => {
    if (!containerRef.current) return
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch (err) {
      console.error("Fullscreen error:", err)
    }
  }, [])

  const toggleMute = useCallback(() => {
    setIsMuted(!isMuted)
  }, [isMuted])

  const skipBack = useCallback(() => {
    setCurrentTime(Math.max(0, currentTime - 10))
  }, [currentTime])

  const skipForward = useCallback(() => {
    setCurrentTime(currentTime + 10)
  }, [currentTime])

  const handleTimeUpdate = useCallback((time: number) => {
    setCurrentTime(time)
  }, [])

  const handleDurationChange = useCallback((dur: number) => {
    setDuration(dur)
  }, [])

  const handleEnded = useCallback(() => {
    if (watchItem.mediaType === "tv" && onNextEpisode) {
      onNextEpisode()
    } else {
      saveProgress()
    }
  }, [watchItem.mediaType, onNextEpisode, saveProgress])

  const handlePlaybackRateChange = useCallback((rate: number) => {
    setPlaybackRate(rate)
    setShowSettings(false)
  }, [])

  const formatTime = (seconds: number): string => {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = Math.floor(seconds % 60)
    if (h > 0) {
      return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
    }
    return `${m}:${s.toString().padStart(2, "0")}`
  }

  const handleExit = useCallback(async () => {
    await saveProgress()
    onClose()
  }, [saveProgress, onClose])

  const handlePiP = useCallback(async () => {
    try {
      const video = document.querySelector("video")
      if (video) {
        if (document.pictureInPictureElement) {
          await document.exitPictureInPicture()
        } else {
          await video.requestPictureInPicture()
        }
      }
    } catch (err) {
      console.error("PiP error:", err)
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 bg-black flex flex-col"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setShowControls(false)}
    >
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center z-10 bg-black/60">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="text-sm text-white/60">Loading stream...</p>
          </div>
        </div>
      )}

      <div className="flex-1 relative">
        <iframe
          ref={iframeRef}
          src={streamUrl}
          className="absolute inset-0 w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          onLoad={handleLoad}
        />
      </div>

      {showControls && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent pt-20 pb-6 px-5 transition-opacity duration-300">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={handleExit}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                >
                  <X className="w-5 h-5 text-white" />
                </button>
                <div>
                  <h3 className="text-sm font-semibold text-white">{watchItem.title}</h3>
                  {watchItem.mediaType === "tv" && watchItem.episode && (
                    <p className="text-xs text-white/50">
                      S{watchItem.season} E{watchItem.episode} {watchItem.episodeName && `- ${watchItem.episodeName}`}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {onStartWatchParty && (
                  <button
                    onClick={onStartWatchParty}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/20 hover:bg-primary/30 transition-colors"
                  >
                    <Users className="w-4 h-4 text-primary" />
                    <span className="text-xs font-medium text-primary">Watch Party</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-center gap-6">
              <button
                onClick={skipBack}
                className="flex items-center justify-center w-12 h-12 rounded-full hover:bg-white/10 transition-colors"
              >
                <RotateCcw className="w-5 h-5 text-white" />
                <span className="text-[10px] text-white/50 absolute -bottom-5">10</span>
              </button>

              <button
                className="flex items-center justify-center w-16 h-16 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
              >
                {false ? (
                  <Pause className="w-8 h-8 text-white" />
                ) : (
                  <Play className="w-8 h-8 text-white ml-1" />
                )}
              </button>

              <button
                onClick={skipForward}
                className="flex items-center justify-center w-12 h-12 rounded-full hover:bg-white/10 transition-colors"
              >
                <RotateCcw className="w-5 h-5 text-white scale-x-[-1]" />
                <span className="text-[10px] text-white/50 absolute -bottom-5">10</span>
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={toggleMute}
                  className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-white/10 transition-colors"
                >
                  {isMuted ? (
                    <VolumeX className="w-5 h-5 text-white" />
                  ) : (
                    <Volume2 className="w-5 h-5 text-white" />
                  )}
                </button>
                <span className="text-xs text-white/70 min-w-[45px]">
                  {formatTime(currentTime)} / {formatTime(duration || 0)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowSettings(!showSettings)}
                  className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-white/10 transition-colors"
                >
                  <Settings className="w-5 h-5 text-white" />
                </button>
                <button
                  onClick={handlePiP}
                  className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-white/10 transition-colors"
                >
                  <PictureInPicture className="w-5 h-5 text-white" />
                </button>
                <button
                  onClick={toggleFullscreen}
                  className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-white/10 transition-colors"
                >
                  {isFullscreen ? (
                    <Minimize className="w-5 h-5 text-white" />
                  ) : (
                    <Maximize className="w-5 h-5 text-white" />
                  )}
                </button>
              </div>
            </div>

            {showSettings && (
              <div className="absolute bottom-20 right-5 bg-black/90 rounded-xl border border-white/10 p-3 min-w-[180px]">
                <p className="text-xs text-white/50 mb-2 px-2">Playback Speed</p>
                {[0.5, 0.75, 1, 1.25, 1.5, 2].map((rate) => (
                  <button
                    key={rate}
                    onClick={() => handlePlaybackRateChange(rate)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm ${
                      playbackRate === rate ? "bg-primary/20 text-primary" : "text-white/70 hover:bg-white/10"
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
                <div className="border-t border-white/10 mt-2 pt-2">
                  <p className="text-xs text-white/50 mb-2 px-2">Quality</p>
                  {["auto", "1080p", "720p", "480p"].map((q) => (
                    <button
                      key={q}
                      onClick={() => {
                        setQuality(q as any)
                        setShowSettings(false)
                      }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm ${
                        quality === q ? "bg-primary/20 text-primary" : "text-white/70 hover:bg-white/10"
                      }`}
                    >
                      {q === "auto" ? "Auto" : q}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
