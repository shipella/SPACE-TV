"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { motion } from "framer-motion"
import { AlertCircle, Loader2, SkipForward, Users } from "lucide-react"
import { GlassButton, GlassCard } from "@/components/ui/liquid-glass"
import { PlayerControls } from "@/components/player/PlayerControls"
import { PlayerResumePrompt } from "@/components/player/PlayerResumePrompt"
import { PlayerTopBar } from "@/components/player/PlayerTopBar"
import { PlayerViewport, type PlayerViewportHandle } from "@/components/player/PlayerViewport"
import { usePlayerState } from "@/components/player/usePlayerState"
import { useStreamSource } from "@/hooks/use-stream-source"
import { enterPlayerImmersive, exitPlayerImmersive, lockPlayerLandscape, unlockPlayerOrientation } from "@/lib/player-orientation"
import { clearPlaybackProgress, loadPlaybackProgress, savePlaybackProgress } from "@/lib/stream/progress"
import type { WatchItem } from "@/lib/streaming"
import { usePlayerStore } from "@/store/use-player-store"

interface PlayerShellProps {
  watchItem: WatchItem
  onClose: () => void
  onNextEpisode?: () => void
  onStartWatchParty?: () => void
}

export function PlayerShell({ watchItem, onClose, onNextEpisode, onStartWatchParty }: PlayerShellProps) {
  const viewportRef = useRef<PlayerViewportHandle>(null)
  const progressTimerRef = useRef<number | null>(null)
  const [playerError, setPlayerError] = useState<string | null>(null)
  const [resumeTime, setResumeTime] = useState<number | null>(null)
  const [resumePromptOpen, setResumePromptOpen] = useState(false)
  const [resumeConsumed, setResumeConsumed] = useState(false)
  const [embedStartAt, setEmbedStartAt] = useState<number | null>(null)
  const [embedSessionKey, setEmbedSessionKey] = useState(0)

  const volume = usePlayerStore((state) => state.volume)
  const setVolume = usePlayerStore((state) => state.setVolume)
  const isMuted = usePlayerStore((state) => state.isMuted)
  const setIsMuted = usePlayerStore((state) => state.setIsMuted)

  const { source, state, reload } = useStreamSource(watchItem)
  const isProviderManaged = source?.mode === "embed"

  const playerState = usePlayerState({ autoHideDelay: 3200 })
  const hasQueue = (watchItem.queue?.length || 0) > 0

  const subtitle = useMemo(() => {
    if (watchItem.mediaType === "tv" && watchItem.episode) {
      return `Season ${watchItem.season || 1} Episode ${watchItem.episode}`
    }
    return undefined
  }, [watchItem.episode, watchItem.mediaType, watchItem.season])

  const playbackSource = useMemo(() => {
    if (!source || source.mode !== "embed") {
      return source
    }

    if (!embedStartAt || embedStartAt <= 0) {
      return source
    }

    try {
      const proxiedUrl = new URL(source.proxyUrl)
      proxiedUrl.searchParams.set("startAt", String(embedStartAt))
      proxiedUrl.searchParams.set("session", String(embedSessionKey))

      const targetUrl = new URL(source.url)
      targetUrl.searchParams.set("startAt", String(embedStartAt))
      targetUrl.searchParams.set("session", String(embedSessionKey))

      return {
        ...source,
        url: targetUrl.toString(),
        proxyUrl: proxiedUrl.toString(),
      }
    } catch {
      return source
    }
  }, [embedSessionKey, embedStartAt, source])

  const persistProgress = useCallback(() => {
    const activeSource = playbackSource || source
    if (!activeSource) return

    const snapshot = viewportRef.current?.getSnapshot()
    if (!snapshot?.duration || !snapshot.currentTime) return

    if (snapshot.currentTime / snapshot.duration >= 0.95) {
      clearPlaybackProgress(watchItem)
      return
    }

    savePlaybackProgress({
      tmdbId: watchItem.tmdbId,
      mediaType: watchItem.mediaType,
      season: watchItem.season,
      episode: watchItem.episode,
      progressSeconds: snapshot.currentTime,
      durationSeconds: snapshot.duration,
      lastPlayedAt: Date.now(),
      sourceProvider: activeSource.provider,
    })
    console.info("[stream] progress saved", { tmdbId: watchItem.tmdbId, progress: snapshot.currentTime })
  }, [playbackSource, source, watchItem])

  useEffect(() => {
    const savedProgress = loadPlaybackProgress(watchItem)
    if (savedProgress) {
      setResumeTime(savedProgress.progressSeconds)
      setResumePromptOpen(true)
      setResumeConsumed(false)
      setEmbedStartAt(null)
      console.info("[stream] resume state loaded", { tmdbId: watchItem.tmdbId, progress: savedProgress.progressSeconds })
    } else {
      setResumeTime(null)
      setResumePromptOpen(false)
      setResumeConsumed(true)
      setEmbedStartAt(null)
    }
  }, [watchItem])

  useEffect(() => {
    void lockPlayerLandscape()
    void enterPlayerImmersive()

    return () => {
      persistProgress()
      void exitPlayerImmersive()
      void unlockPlayerOrientation()
    }
  }, [persistProgress])

  useEffect(() => {
    if (!isProviderManaged) return
    setVolume(1)
    setIsMuted(false)
  }, [isProviderManaged, setIsMuted, setVolume])

  useEffect(() => {
    progressTimerRef.current = window.setInterval(() => {
      persistProgress()
    }, 8000)

    return () => {
      if (progressTimerRef.current) {
        window.clearInterval(progressTimerRef.current)
      }
    }
  }, [persistProgress])

  useEffect(() => {
    const handleFullscreenChange = async () => {
      const active = !!document.fullscreenElement
      playerState.setIsFullscreen(active)

      try {
        const orientation = (screen as Screen & { orientation?: { lock?: (mode: string) => Promise<void>; unlock?: () => void } }).orientation
        if (active && orientation?.lock) {
          await orientation.lock("landscape")
        }
        if (!active && orientation?.unlock) {
          orientation.unlock()
        }
      } catch {
        // ignore unsupported orientation APIs
      }
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange)
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange)
  }, [playerState.setIsFullscreen])

  useEffect(() => {
    if (!source || !resumeTime || resumeConsumed) return
    if (state.status !== "ready") return

    setResumePromptOpen(true)
  }, [resumeConsumed, resumeTime, source, state.status])

  const handleViewportStateChange = useCallback((snapshot: { currentTime?: number; duration?: number; paused?: boolean; buffered?: number }) => {
    playerState.setCurrentTime(snapshot.currentTime || 0)
    playerState.setDuration(snapshot.duration || 0)
    playerState.setBuffered(snapshot.buffered || 0)
    playerState.setIsPlaying(!(snapshot.paused ?? false))
  }, [playerState.setBuffered, playerState.setCurrentTime, playerState.setDuration, playerState.setIsPlaying])

  const handleTogglePlay = useCallback(async () => {
    await viewportRef.current?.togglePlay()
    playerState.registerInteraction()
  }, [playerState.registerInteraction])

  const handleSeek = useCallback((time: number) => {
    viewportRef.current?.seekTo(time)
    playerState.setCurrentTime(time)
  }, [playerState.setCurrentTime])

  const handleClose = useCallback(async () => {
    persistProgress()
    onClose()
  }, [onClose, persistProgress])

  const handleVolumeChange = useCallback((nextVolume: number) => {
    const normalized = Math.max(0, Math.min(1, nextVolume))
    setVolume(normalized)
    setIsMuted(normalized === 0)
    viewportRef.current?.setVolume(normalized)
    viewportRef.current?.setMuted(normalized === 0)
    playerState.registerInteraction()
  }, [playerState.registerInteraction, setIsMuted, setVolume])

  const handleLoadingChange = useCallback((loading: boolean) => {
    playerState.setIsLoading(loading)
  }, [playerState.setIsLoading])

  const handleQualityChange = useCallback((qualities: Parameters<typeof playerState.setQualities>[0], selected: number) => {
    playerState.setQualities(qualities)
    playerState.setSelectedQuality(selected)
  }, [playerState.setQualities, playerState.setSelectedQuality])

  const handleResume = useCallback(async () => {
    if (resumeTime) {
      if (source?.mode === "embed") {
        setEmbedStartAt(resumeTime)
      } else {
        viewportRef.current?.seekTo(resumeTime)
        await viewportRef.current?.play()
      }
    }
    setResumePromptOpen(false)
    setResumeConsumed(true)
  }, [resumeTime, source?.mode])

  const handleStartOver = useCallback(async () => {
    clearPlaybackProgress(watchItem)
    if (source?.mode === "embed") {
      setEmbedStartAt(0)
      setEmbedSessionKey((value) => value + 1)
    } else {
      viewportRef.current?.seekTo(0)
      await viewportRef.current?.play()
    }
    setResumePromptOpen(false)
    setResumeConsumed(true)
  }, [source?.mode, watchItem])

  const toggleFullscreen = useCallback(async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen()
      return
    }

    await document.documentElement.requestFullscreen()
  }, [])

  const loadingMessage = state.status === "fallback"
    ? "Primary source failed, trying backup..."
    : state.status === "resolving" || state.status === "loading-provider"
      ? "Loading video..."
      : null

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.985, filter: "blur(12px)" }}
      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
      exit={{ opacity: 0, scale: 0.99, filter: "blur(10px)" }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="fixed inset-0 z-50 flex flex-col bg-[#03070f]"
      onMouseMove={playerState.registerInteraction}
      onTouchStart={playerState.registerInteraction}
      onClick={() => {
        if (!playerState.showControls) {
          playerState.registerInteraction()
        }
      }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(71,194,255,0.18),transparent_28%)]" />

      <PlayerViewport
        ref={viewportRef}
        source={playbackSource}
        playbackRate={playerState.playbackRate}
        muted={isMuted}
        volume={volume}
        onLoadingChange={handleLoadingChange}
        onError={setPlayerError}
        onStateChange={handleViewportStateChange}
        onQualityChange={handleQualityChange}
      />

      {(loadingMessage || playerState.isLoading || playerError || state.status === "error") && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#050915]/78 backdrop-blur-sm">
          <GlassCard className="flex min-w-[260px] max-w-[88vw] flex-col items-center gap-4 rounded-[30px] px-6 py-7 text-center" intensity="strong">
            {playerError || state.status === "error" ? (
              <AlertCircle className="h-8 w-8 text-rose-400" />
            ) : (
              <Loader2 className="h-8 w-8 animate-spin text-sky-300" />
            )}
            <div>
              <p className="text-base font-semibold text-white">{playerError || (state.status === "error" ? state.message : loadingMessage || "Loading video...")}</p>
            </div>
            {(playerError || state.status === "error") && (
              <GlassButton onClick={() => void reload()} variant="primary" className="px-5 py-2 text-sm">
                Retry
              </GlassButton>
            )}
          </GlassCard>
        </div>
      )}

      {resumePromptOpen && resumeTime ? (
        <PlayerResumePrompt progressSeconds={resumeTime} onResume={() => void handleResume()} onStartOver={() => void handleStartOver()} />
      ) : null}

      {isProviderManaged && !playerState.showControls ? (
        <button
          type="button"
          aria-label="Show player controls"
          className="absolute inset-0 z-20"
          onClick={playerState.registerInteraction}
        />
      ) : null}

      {isProviderManaged ? (
        playerState.showControls ? <PlayerTopBar title={watchItem.title} subtitle={subtitle} onClose={handleClose} /> : null
      ) : (
        <PlayerControls
          visible={playerState.showControls}
          title={watchItem.title}
          subtitle={subtitle}
          isPlaying={playerState.isPlaying}
          isMuted={isMuted}
          volume={volume}
          currentTime={playerState.currentTime}
          duration={playerState.duration}
          buffered={playerState.buffered}
          isFullscreen={playerState.isFullscreen}
          showSettings={playerState.showSettings}
          showVolumeSlider={playerState.showVolumeSlider}
          playbackRate={playerState.playbackRate}
          qualities={playerState.qualities}
          selectedQuality={playerState.selectedQuality}
          onClose={handleClose}
          onTogglePlay={() => void handleTogglePlay()}
          onRewind={() => viewportRef.current?.seekBy(-10)}
          onForward={() => viewportRef.current?.seekBy(10)}
          onVolumeChange={handleVolumeChange}
          onToggleFullscreen={() => void toggleFullscreen()}
          onToggleSettings={playerState.toggleSettings}
          onToggleVolumeSlider={playerState.toggleVolumeSlider}
          onSeek={handleSeek}
          onSeekStart={playerState.registerInteraction}
          onSeekEnd={playerState.scheduleHide}
          onPlaybackRateChange={(rate) => {
            playerState.setPlaybackRate(rate)
            viewportRef.current?.setPlaybackRate(rate)
          }}
          onQualityChange={(quality) => {
            playerState.setSelectedQuality(quality)
            viewportRef.current?.setQuality(quality)
          }}
          onClosePanels={playerState.closePanels}
        />
      )}

      {!isProviderManaged && (hasQueue || onStartWatchParty) && playerState.showControls && (
        <div className="absolute bottom-40 right-5 z-30 flex flex-col items-end gap-2">
          {hasQueue && onNextEpisode ? (
            <GlassButton onClick={onNextEpisode} variant="ghost" className="px-4 py-2 text-sm">
              <SkipForward className="h-4 w-4" />
              Next episode
            </GlassButton>
          ) : null}
          {onStartWatchParty ? (
            <GlassButton onClick={onStartWatchParty} variant="ghost" className="px-4 py-2 text-sm">
              <Users className="h-4 w-4" />
              Watch party
            </GlassButton>
          ) : null}
        </div>
      )}
    </motion.div>
  )
}
