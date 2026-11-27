"use client"

import Hls from "hls.js"
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react"
import type { StreamSource } from "@/lib/stream/resolver"
import type { PlayerQualityOption } from "@/components/player/usePlayerState"
import { Capacitor } from "@capacitor/core"

interface EmbeddedPlayerState {
  currentTime?: number
  duration?: number
  paused?: boolean
  buffered?: number
  qualities?: PlayerQualityOption[]
  selectedQuality?: number
}

export interface PlayerViewportHandle {
  play: () => Promise<void>
  pause: () => void
  togglePlay: () => Promise<void>
  seekBy: (seconds: number) => void
  seekTo: (seconds: number) => void
  setMuted: (muted: boolean) => void
  setVolume: (volume: number) => void
  setPlaybackRate: (rate: number) => void
  setQuality: (quality: number) => void
  getSnapshot: () => EmbeddedPlayerState
}

interface PlayerViewportProps {
  source: StreamSource | null
  playbackRate: number
  muted: boolean
  volume: number
  onLoadingChange: (loading: boolean) => void
  onError: (message: string | null) => void
  onStateChange: (snapshot: EmbeddedPlayerState) => void
  onQualityChange: (qualities: PlayerQualityOption[], selected: number) => void
  onControllabilityChange?: (controllable: boolean) => void
}

function getBest1080pLevel(levels: Array<{ height?: number }>) {
  if (!levels.length) return -1

  const exact = levels.findIndex((level) => level.height === 1080)
  if (exact >= 0) return exact

  let bestIndex = -1
  let bestHeight = 0

  levels.forEach((level, index) => {
    const height = level.height || 0
    if (height <= 1080 && height >= bestHeight) {
      bestHeight = height
      bestIndex = index
    }
  })

  return bestIndex >= 0 ? bestIndex : levels.length - 1
}

export const PlayerViewport = forwardRef<PlayerViewportHandle, PlayerViewportProps>(function PlayerViewport(
  { source, playbackRate, muted, volume, onLoadingChange, onError, onStateChange, onQualityChange, onControllabilityChange = () => {} },
  ref,
) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const hlsRef = useRef<Hls | null>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const sourceRef = useRef(source)
  sourceRef.current = source
  const onStateChangeRef = useRef(onStateChange)
  onStateChangeRef.current = onStateChange
  const embedStateRef = useRef<{ currentTime: number; duration: number; paused: boolean; buffered: number } | null>(null)

  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (source?.mode === "embed") {
      setIsLoading(true)
    }
  }, [source])

  const isDirect = source?.mode === "direct"
  const isNative = Capacitor.isNativePlatform()

  const getDirectSnapshot = () => {
    const video = videoRef.current
    if (!video) {
      return { currentTime: 0, duration: 0, paused: true, buffered: 0 }
    }

    const buffered = video.buffered.length > 0 ? video.buffered.end(video.buffered.length - 1) : 0
    return {
      currentTime: video.currentTime || 0,
      duration: Number.isFinite(video.duration) ? video.duration : 0,
      paused: video.paused,
      buffered,
    }
  }

  const sendEmbedCommand = (cmd: string, payload?: Record<string, unknown>) => {
    const iframe = iframeRef.current
    if (!iframe?.contentWindow) return false
    try { iframe.contentWindow.postMessage({ type: "PLAYER_CMD", cmd, ...payload }, "*") } catch { return false }
    return true
  }

  useEffect(() => {
    embedStateRef.current = null
    if (sourceRef.current?.mode === "embed") {
      const t = window.setTimeout(() => sendEmbedCommand("getState"), 50)
      return () => window.clearTimeout(t)
    }
  }, [source?.proxyUrl])

  useImperativeHandle(ref, () => ({
    play: async () => {
      if (videoRef.current) {
        try {
          await videoRef.current.play()
        } catch {
          videoRef.current.muted = true
          await videoRef.current.play().catch(() => {})
        }
      } else {
        sendEmbedCommand("play")
        onStateChangeRef.current({ ...(embedStateRef.current as any), paused: false })
      }
    },
    pause: () => {
      if (videoRef.current) {
        videoRef.current.pause()
      } else {
        sendEmbedCommand("pause")
        onStateChangeRef.current({ ...(embedStateRef.current as any), paused: true })
      }
    },
    togglePlay: async () => {
      if (videoRef.current) {
        if (videoRef.current.paused) {
          await videoRef.current.play().catch(() => {})
        } else {
          videoRef.current.pause()
        }
      } else {
        sendEmbedCommand("togglePlay")
        if (embedStateRef.current?.paused !== undefined) {
          onStateChangeRef.current({ ...(embedStateRef.current as any), paused: !embedStateRef.current.paused })
        }
      }
    },
    seekBy: (seconds: number) => {
      if (videoRef.current) {
        videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime + seconds)
      } else {
        sendEmbedCommand("seekBy", { delta: seconds })
        onStateChangeRef.current({ ...(embedStateRef.current as any), currentTime: Math.max(0, (embedStateRef.current?.currentTime ?? 0) + seconds) })
      }
    },
    seekTo: (seconds: number) => {
      if (videoRef.current) {
        videoRef.current.currentTime = Math.max(0, seconds)
      } else {
        sendEmbedCommand("seek", { seconds })
        onStateChangeRef.current({ ...(embedStateRef.current as any), currentTime: Math.max(0, seconds) })
      }
    },
    setMuted: (nextMuted: boolean) => {
      if (videoRef.current) {
        videoRef.current.muted = nextMuted
      } else {
        sendEmbedCommand("setMuted", { muted: nextMuted })
      }
    },
    setVolume: (nextVolume: number) => {
      if (videoRef.current) {
        videoRef.current.volume = nextVolume
      } else {
        sendEmbedCommand("setVolume", { volume: nextVolume })
      }
    },
    setPlaybackRate: (rate: number) => {
      if (videoRef.current) {
        videoRef.current.playbackRate = rate
      } else {
        sendEmbedCommand("setPlaybackRate", { rate })
      }
    },
    setQuality: (quality: number) => {
      if (hlsRef.current) {
        hlsRef.current.currentLevel = quality
      }
    },
    getSnapshot: () => (sourceRef.current?.mode === "embed" ? (embedStateRef.current ?? { currentTime: 0, duration: 0, paused: true, buffered: 0 }) : getDirectSnapshot()),
  }), [])

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (sourceRef.current?.mode !== "direct") return
      onStateChange(getDirectSnapshot())
    }, 400)

    return () => window.clearInterval(interval)
  }, [onStateChange])

  useEffect(() => {
    const video = videoRef.current
    if (!source || !video) {
      if (hlsRef.current) {
        hlsRef.current.destroy()
        hlsRef.current = null
      }
      return
    }

    onLoadingChange(true)
    onError(null)

    const cleanup = () => {
      if (hlsRef.current) {
        hlsRef.current.destroy()
        hlsRef.current = null
      }
      video.pause()
      video.removeAttribute("src")
      video.load()
    }

    const handleReady = async () => {
      onLoadingChange(false)
      video.playbackRate = playbackRate
      video.volume = volume
      video.muted = muted

      try {
        await video.play()
      } catch {
        video.muted = true
        await video.play().catch(() => {})
      }
    }

    const handleError = () => {
      onLoadingChange(false)
      onError("No approved source available.")
    }

    const proxyUrl = source.proxyUrl

    if (Hls.isSupported() && /\.m3u8(\?|#|$)/i.test(proxyUrl)) {
      const hls = new Hls({ enableWorker: true, lowLatencyMode: true })
      hlsRef.current = hls
      hls.loadSource(proxyUrl)
      hls.attachMedia(video)

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        const levels = hls.levels || []
        const nextQualities: PlayerQualityOption[] = [{ label: "Auto", value: -1 }, ...levels.map((level, index) => ({ label: level.height ? `${level.height}p` : `${Math.round(level.bitrate / 1000)} kbps`, value: index }))]
        const preferredLevel = getBest1080pLevel(levels)
        hls.currentLevel = preferredLevel
        onQualityChange(nextQualities, preferredLevel)
        void handleReady()
      })

      hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
        const levels = hls.levels || []
        const nextQualities: PlayerQualityOption[] = [{ label: "Auto", value: -1 }, ...levels.map((level, index) => ({ label: level.height ? `${level.height}p` : `${Math.round(level.bitrate / 1000)} kbps`, value: index }))]
        onQualityChange(nextQualities, typeof data.level === "number" ? data.level : -1)
      })

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          handleError()
        }
      })
    } else {
      onQualityChange([{ label: "1080p", value: -1 }], -1)
      video.src = proxyUrl
      video.addEventListener("loadedmetadata", handleReady)
      video.addEventListener("canplay", handleReady)
      video.addEventListener("error", handleError)
      video.load()
    }

    return () => {
      video.removeEventListener("loadedmetadata", handleReady)
      video.removeEventListener("canplay", handleReady)
      video.removeEventListener("error", handleError)
      cleanup()
    }
  }, [muted, onError, onLoadingChange, onQualityChange, playbackRate, source, volume])

  useEffect(() => {
    if (!videoRef.current) return
    videoRef.current.muted = muted
    videoRef.current.volume = volume
    videoRef.current.playbackRate = playbackRate
  }, [isDirect, muted, playbackRate, volume])

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return
      const payload = event.data
      if (!payload || typeof payload !== "object") return

      const mergeEmbedState = (partial: Partial<EmbeddedPlayerState>) => {
        const current = embedStateRef.current
        const next: EmbeddedPlayerState = current ? { ...current } : {}
        if (partial.currentTime !== undefined && partial.currentTime !== null) next.currentTime = partial.currentTime
        if (partial.duration !== undefined && partial.duration !== null) next.duration = partial.duration
        if (partial.paused !== undefined && partial.paused !== null) next.paused = partial.paused
        if (partial.buffered !== undefined && partial.buffered !== null) next.buffered = partial.buffered
        embedStateRef.current = next as { currentTime: number; duration: number; paused: boolean; buffered: number }
        onStateChangeRef.current(next)
      }

      if (payload.type === "PLAYER_STATE") {
        const data = payload.data
        if (data && typeof data === "object") {
          mergeEmbedState({
            currentTime: data.currentTime,
            duration: data.duration,
            paused: data.paused,
            buffered: data.buffered,
          })
        }
        return
      }

      if (payload.type === "PLAYER_CAPABILITY") {
        const data = payload.data
        if (data && typeof data === "object" && typeof data.controllable === "boolean") {
          onControllabilityChange(data.controllable)
        }
        return
      }

      if (payload.type === "PLAYER_EVENT" && payload.data) {
        const evt = payload.data
        const partial: Partial<EmbeddedPlayerState> = {}
        if (evt.currentTime !== undefined && evt.currentTime !== null) partial.currentTime = Number(evt.currentTime)
        if (evt.duration !== undefined && evt.duration !== null) partial.duration = Number(evt.duration)
        if (typeof evt.event === "string") {
          if (evt.event === "pause" || evt.event === "ended") partial.paused = true
          else if (evt.event === "play" || evt.event === "playing" || evt.event === "resume") partial.paused = false
        }
        mergeEmbedState(partial)
      }

      if (payload.type === "PLAYER_ERROR") {
        setIsLoading(false)
        onLoadingChange(false)
        console.warn("[player] proxy error", payload?.message ?? payload?.data)
        onError(typeof payload?.message === "string" ? payload.message : "Stream failed to load.")
        return
      }
    }

    window.addEventListener("message", handleMessage)
    return () => window.removeEventListener("message", handleMessage)
  }, [onControllabilityChange, onError, onLoadingChange])

  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      {isNative && source?.provider === "torrent" ? (
        <div className="fixed inset-0 z-50 bg-[#03070f] flex items-center justify-center">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(71,194,255,0.18),transparent_28%)]" />
          <div className="relative glass-heavy rounded-3xl px-10 py-10 flex flex-col items-center gap-5 min-w-[320px]">
            <div className="w-14 h-14 border-4 border-[var(--cyan-glow)] border-t-transparent rounded-full animate-spin" />
            <div className="text-center">
              <h2 className="text-white text-xl font-semibold mb-2">Streaming via P2P</h2>
              <p className="text-white/60 text-sm">
                {source.label || 'Starting native player...'}
              </p>
            </div>
          </div>
        </div>
      ) : source && source.mode === "direct" ? (
        <video ref={videoRef} className="absolute inset-0 h-full w-full bg-black object-contain" playsInline preload="auto" />
      ) : source && source.mode === "embed" && source.proxyUrl ? (
        <>
          {isLoading && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#03070f]/90 backdrop-blur-sm">
              <div className="glass-heavy rounded-2xl px-8 py-6 flex flex-col items-center gap-4">
                <div className="w-10 h-10 border-3 border-[var(--cyan-glow)] border-t-transparent rounded-full animate-spin" />
                <p className="text-white/80 text-sm">Loading stream...</p>
              </div>
            </div>
          )}
          <iframe
            ref={iframeRef}
            src={source.proxyUrl}
            className="absolute inset-0 h-full w-full border-0 bg-black"
            allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
            allowFullScreen
            referrerPolicy="origin-when-cross-origin"
            onLoad={() => {
              setIsLoading(false)
              onLoadingChange(false)
              sendEmbedCommand("getState")
              onStateChangeRef.current({ currentTime: 0, duration: 0, paused: false, buffered: 0 })
            }}
          />
        </>
      ) : null}
    </div>
  )
})
