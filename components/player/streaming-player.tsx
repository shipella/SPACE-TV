"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  AlertCircle,
  Loader2,
  Maximize,
  Minimize,
  PictureInPicture,
  RotateCcw,
  Settings,
  SkipForward,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react"
import { supabase } from "@/lib/supabase"
import type { WatchItem } from "@/lib/streaming"
import { fetchCineStreamMoviePlayerHtml } from "@/lib/cinestream"
import { fetchWebtorTvPlayerHtml } from "@/lib/webtor"
import { getEmbedIframeAttributes, useAdBlocker } from "@/hooks/use-ad-blocker"
import { enterPlayerImmersive, exitPlayerImmersive, lockPlayerLandscape, unlockPlayerOrientation } from "@/lib/player-orientation"
import { GlassButton, GlassCard, GlassIconButton } from "@/components/ui/liquid-glass"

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
}: StreamingPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<number | null>(null)

  const [playerLoaded, setPlayerLoaded] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [showControls, setShowControls] = useState(true)
  const [showSettings, setShowSettings] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentTime, setCurrentTime] = useState(initialTime)
  const [duration, setDuration] = useState(0)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [playerHtml, setPlayerHtml] = useState<string | null>(null)
  const [retryKey, setRetryKey] = useState(0)

  useAdBlocker({ containerRef, enabled: true })

  const providerName = watchItem.mediaType === "movie" ? "CineStream" : "Webtor"

  const saveProgress = useCallback(async () => {
    try {
      const userId = localStorage.getItem("spacetv_user_id")
      if (!userId) return

      await supabase.from("watch_history").upsert(
        {
          user_id: userId,
          tmdb_id: watchItem.tmdbId,
          media_type: watchItem.mediaType,
          progress_seconds: currentTime,
          duration,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,tmdb_id,media_type" },
      )
    } catch (err) {
      console.error("Failed to save progress:", err)
    }
  }, [currentTime, duration, watchItem])

  useEffect(() => {
    setIsLoading(true)
    setPlayerLoaded(false)
    setError(null)
    setPlayerHtml(null)
  }, [retryKey, watchItem.episode, watchItem.mediaType, watchItem.season, watchItem.tmdbId])

  useEffect(() => {
    let active = true

    const load = watchItem.mediaType === "movie"
      ? fetchCineStreamMoviePlayerHtml(watchItem.tmdbId)
      : fetchWebtorTvPlayerHtml(watchItem.tmdbId, watchItem.season || 1, watchItem.episode || 1)

    load
      .then((html) => {
        if (!active) return
        setPlayerHtml(html)
      })
      .catch((err) => {
        if (!active) return
        setError(err instanceof Error ? err.message : `Unable to load ${providerName} right now`)
        setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [providerName, retryKey, watchItem.episode, watchItem.mediaType, watchItem.season, watchItem.tmdbId])

  useEffect(() => {
    void lockPlayerLandscape()
    void enterPlayerImmersive()
    return () => {
      void exitPlayerImmersive()
      void unlockPlayerOrientation()
    }
  }, [])

  useEffect(() => {
    progressRef.current = window.setInterval(() => {
      saveProgress()
    }, 10000)

    return () => {
      if (progressRef.current) window.clearInterval(progressRef.current)
    }
  }, [saveProgress])

  useEffect(() => {
    const handleFullscreenChange = async () => {
      const active = !!document.fullscreenElement
      setIsFullscreen(active)

      try {
        const orientation = (screen as Screen & { orientation?: { lock?: (mode: string) => Promise<void>; unlock?: () => void } }).orientation
        if (active && orientation?.lock) {
          await orientation.lock("landscape")
        }
        if (!active && orientation?.unlock) {
          orientation.unlock()
        }
      } catch {
        // ignore
      }
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange)
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange)
  }, [])

  const handleIframeLoad = () => {
    setPlayerLoaded(true)
    setIsLoading(false)
    setError(null)
  }

  const handleIframeError = () => {
    setPlayerLoaded(false)
    setIsLoading(false)
    setError(`Unable to load ${providerName} right now`)
  }

  const toggleFullscreen = async () => {
    if (!containerRef.current) return
    if (document.fullscreenElement) {
      await document.exitFullscreen()
      return
    }
    await containerRef.current.requestFullscreen()
  }

  const handleRetry = () => {
    setPlayerLoaded(false)
    setIsLoading(true)
    setError(null)
    setRetryKey((value) => value + 1)
  }

  const handleClose = async () => {
    await saveProgress()
    onClose()
  }

  const handlePiP = async () => {
    try {
      const video = document.querySelector("video")
      if (!video) return

      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture()
      } else {
        await video.requestPictureInPicture()
      }
    } catch {
      // ignore
    }
  }

  const iframeProps = getEmbedIframeAttributes()
  const hasQueue = (watchItem.queue?.length || 0) > 0

  return (
    <div ref={containerRef} className="fixed inset-0 z-50 flex flex-col bg-[#03070f]" onMouseMove={() => setShowControls(true)}>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(71,194,255,0.18),transparent_28%)]" />

      <div className="relative flex-1 overflow-hidden">
        {playerHtml && (
          <iframe
            key={`${watchItem.mediaType}-${watchItem.tmdbId}-${watchItem.season || 0}-${watchItem.episode || 0}-${retryKey}-${playerLoaded ? "loaded" : "idle"}`}
            srcDoc={playerHtml || undefined}
            className="absolute inset-0 h-full w-full border-0"
            allow={iframeProps.allow}
            allowFullScreen={iframeProps.allowFullScreen}
            referrerPolicy={iframeProps.referrerPolicy}
            sandbox={iframeProps.sandbox}
            onLoad={handleIframeLoad}
            onError={handleIframeError}
          />
        )}

        {(isLoading || error) && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#050915]/88 backdrop-blur-sm">
            <GlassCard className="flex min-w-[240px] flex-col items-center gap-4 rounded-[30px] px-6 py-7 text-center" intensity="strong">
              {error ? (
                <AlertCircle className="h-8 w-8 text-rose-400" />
              ) : (
                <Loader2 className="h-8 w-8 animate-spin text-sky-300" />
              )}
              <div>
                <p className="text-base font-semibold text-white">{error || `Loading ${providerName}`}</p>
                <p className="mt-1 text-sm text-white/54">{error ? "Retry the embed." : "Preparing stream player..."}</p>
              </div>
              {error && (
                <GlassButton onClick={handleRetry} variant="primary" className="px-5 py-2 text-sm">
                  Retry playback
                </GlassButton>
              )}
            </GlassCard>
          </div>
        )}
      </div>

      {showControls && (
        <div className="absolute inset-x-0 top-0 z-20 px-5 pb-6 pt-5 safe-area-top">
          <div className="flex items-center justify-between">
            <GlassIconButton onClick={handleClose} size="sm" aria-label="Close player">
              <X className="h-5 w-5" />
            </GlassIconButton>

            <GlassCard className="rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-sky-100/78" intensity="medium">
              {providerName}
            </GlassCard>
          </div>
        </div>
      )}

      {showControls && (
        <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black via-black/72 to-transparent px-5 pb-6 pt-20 safe-area-bottom">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-white">{watchItem.title}</h3>
              {watchItem.mediaType === "tv" && watchItem.episode && (
                <p className="text-sm text-white/52">Season {watchItem.season} Episode {watchItem.episode}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              {hasQueue && onNextEpisode && (
                <GlassButton onClick={onNextEpisode} variant="ghost" className="px-4 py-2 text-sm">
                  <SkipForward className="h-4 w-4" />
                  Next
                </GlassButton>
              )}
              {onStartWatchParty && (
                <GlassButton onClick={onStartWatchParty} variant="ghost" className="px-4 py-2 text-sm">
                  <Users className="h-4 w-4" />
                  Watch party
                </GlassButton>
              )}
            </div>
          </div>

          <div className="mb-6 flex items-center justify-center gap-7">
            <button onClick={() => setCurrentTime((value) => Math.max(0, value - 10))} className="flex h-12 w-12 items-center justify-center rounded-full bg-white/8 text-white">
              <RotateCcw className="h-5 w-5" />
            </button>
            <GlassIconButton size="lg" aria-label="Play" className="shadow-[0_0_30px_rgba(210,248,255,0.18)]">
              <div className="ml-1 h-0 w-0 border-b-[10px] border-l-[16px] border-t-[10px] border-b-transparent border-l-current border-t-transparent" />
            </GlassIconButton>
            <button onClick={() => setCurrentTime((value) => value + 10)} className="flex h-12 w-12 items-center justify-center rounded-full bg-white/8 text-white">
              <RotateCcw className="h-5 w-5 scale-x-[-1]" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <GlassIconButton onClick={() => setIsMuted((value) => !value)} size="sm" aria-label="Toggle mute">
                {isMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
              </GlassIconButton>
              <GlassIconButton onClick={handlePiP} size="sm" aria-label="Picture in picture">
                <PictureInPicture className="h-5 w-5" />
              </GlassIconButton>
            </div>

            <div className="flex items-center gap-2">
              <GlassIconButton onClick={() => setShowSettings((value) => !value)} size="sm" aria-label="Player settings">
                <Settings className="h-5 w-5" />
              </GlassIconButton>
              <GlassIconButton onClick={toggleFullscreen} size="sm" aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}>
                {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
              </GlassIconButton>
            </div>
          </div>

          <AnimatePresence>
          {showSettings && (
            <motion.div initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.98 }} className="mt-4">
            <GlassCard className="rounded-[28px] p-4" intensity="strong">
              <div className="mb-3 text-sm text-white/62">Playback speed</div>
              <div className="flex flex-wrap gap-2">
                {[0.5, 0.75, 1, 1.25, 1.5, 2].map((speed) => (
                  <GlassButton
                    key={speed}
                    onClick={() => setPlaybackRate(speed)}
                    variant={speed === playbackRate ? "primary" : "ghost"}
                    className="px-4 py-2 text-sm"
                  >
                    {speed}x
                  </GlassButton>
                ))}
              </div>
            </GlassCard>
            </motion.div>
          )}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
