"use client"

import Hls from "hls.js"
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react"
import type { StreamSource } from "@/lib/stream/resolver"
import type { PlayerQualityOption } from "@/components/player/usePlayerState"

interface EmbeddedPlayerState {
  currentTime?: number
  duration?: number
  paused?: boolean
  buffered?: number
  qualities?: PlayerQualityOption[]
  selectedQuality?: number
}

interface EmbeddedPlayerApi {
  play?: () => Promise<void> | void
  pause?: () => void
  toggle?: () => Promise<void> | void
  seekBy?: (seconds: number) => void
  setCurrentTime?: (seconds: number) => void
  setMuted?: (muted: boolean) => void
  setVolume?: (volume: number) => void
  setPlaybackRate?: (rate: number) => void
  setQuality?: (quality: number) => void
  getState?: () => EmbeddedPlayerState | null
}

declare global {
  interface Window {
    __SPACE_TV_PLAYER__?: EmbeddedPlayerApi
  }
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
  { source, playbackRate, muted, volume, onLoadingChange, onError, onStateChange, onQualityChange },
  ref,
) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const hlsRef = useRef<Hls | null>(null)
  const embedStateRef = useRef<EmbeddedPlayerState>({ currentTime: 0, duration: 0, paused: false, buffered: 0 })
  const [iframeSrc, setIframeSrc] = useState<string>("")

  const isDirect = source?.mode === "direct"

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

  const getEmbedSnapshot = () => {
    return embedStateRef.current
  }

  const postEmbedCommand = (command: string, value?: number | boolean) => {
    try {
      iframeRef.current?.contentWindow?.postMessage({ type: "SPACE_TV_COMMAND", command, value }, "*")
    } catch {
      // ignore cross-origin command failures
    }
  }

  useImperativeHandle(ref, () => ({
    play: async () => {
      if (isDirect && videoRef.current) {
        try {
          await videoRef.current.play()
        } catch {
          videoRef.current.muted = true
          await videoRef.current.play().catch(() => {})
        }
        return
      }

      postEmbedCommand("play")
    },
    pause: () => {
      if (isDirect && videoRef.current) {
        videoRef.current.pause()
        return
      }

      postEmbedCommand("pause")
    },
    togglePlay: async () => {
      if (isDirect && videoRef.current) {
        if (videoRef.current.paused) {
          await videoRef.current.play().catch(() => {})
        } else {
          videoRef.current.pause()
        }
        return
      }

      postEmbedCommand("toggle")
    },
    seekBy: (seconds: number) => {
      if (isDirect && videoRef.current) {
        videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime + seconds)
        return
      }

      postEmbedCommand("seekBy", seconds)
    },
    seekTo: (seconds: number) => {
      if (isDirect && videoRef.current) {
        videoRef.current.currentTime = Math.max(0, seconds)
        return
      }

      postEmbedCommand("seekTo", seconds)
    },
    setMuted: (nextMuted: boolean) => {
      if (isDirect && videoRef.current) {
        videoRef.current.muted = nextMuted
        return
      }

      postEmbedCommand("setMuted", nextMuted)
    },
    setVolume: (nextVolume: number) => {
      if (isDirect && videoRef.current) {
        videoRef.current.volume = nextVolume
        return
      }

      postEmbedCommand("setVolume", nextVolume)
    },
    setPlaybackRate: (rate: number) => {
      if (isDirect && videoRef.current) {
        videoRef.current.playbackRate = rate
        return
      }

      postEmbedCommand("setPlaybackRate", rate)
    },
    setQuality: (quality: number) => {
      if (hlsRef.current) {
        hlsRef.current.currentLevel = quality
      }
      postEmbedCommand("setQuality", quality)
    },
    getSnapshot: () => (isDirect ? getDirectSnapshot() : getEmbedSnapshot()),
  }), [isDirect])

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return
      const payload = event.data
      if (!payload || typeof payload !== "object") return

      if (payload.type === "PLAYER_EVENT" && payload.data) {
        const nextState: EmbeddedPlayerState = {
          currentTime: Number(payload.data.currentTime || 0),
          duration: Number(payload.data.duration || 0),
          paused: payload.data.event === "pause" || payload.data.event === "ended"
            ? true
            : payload.data.event === "play"
              ? false
              : embedStateRef.current.paused,
          buffered: embedStateRef.current.buffered,
        }

        embedStateRef.current = nextState
        onStateChange(nextState)
      }
    }

    window.addEventListener("message", handleMessage)
    return () => window.removeEventListener("message", handleMessage)
  }, [onStateChange])

  useEffect(() => {
    const interval = window.setInterval(() => {
      const snapshot = isDirect ? getDirectSnapshot() : getEmbedSnapshot()
      onStateChange(snapshot)
    }, 400)

    return () => window.clearInterval(interval)
  }, [isDirect, onStateChange])

  useEffect(() => {
    if (!source) {
      setIframeSrc((current) => (current ? "" : current))
      return
    }

    if (source.mode === "direct") {
      setIframeSrc((current) => (current ? "" : current))
      return
    }

    onLoadingChange(true)
    onError(null)
    onQualityChange([{ label: "1080p", value: -1 }], -1)
    setIframeSrc((current) => (current === source.proxyUrl ? current : source.proxyUrl))
  }, [onError, onLoadingChange, onQualityChange, source])

  useEffect(() => {
    const video = videoRef.current
    if (!source || !isDirect || !video) {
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

    if (Hls.isSupported() && /\.m3u8(\?|#|$)/i.test(source.proxyUrl)) {
      const hls = new Hls({ enableWorker: true, lowLatencyMode: true })
      hlsRef.current = hls
      hls.loadSource(source.proxyUrl)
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
      video.src = source.proxyUrl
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
  }, [isDirect, muted, onError, onLoadingChange, onQualityChange, playbackRate, source, volume])

  useEffect(() => {
    if (!isDirect) {
      postEmbedCommand("setMuted", muted)
      postEmbedCommand("setVolume", volume)
      postEmbedCommand("setPlaybackRate", playbackRate)
      return
    }

    if (!videoRef.current) return
    videoRef.current.muted = muted
    videoRef.current.volume = volume
    videoRef.current.playbackRate = playbackRate
  }, [iframeSrc, isDirect, muted, playbackRate, volume])

  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      {source && source.mode === "direct" ? (
        <video ref={videoRef} className="absolute inset-0 h-full w-full bg-black object-contain" playsInline preload="auto" />
      ) : source && iframeSrc ? (
        <iframe
          ref={iframeRef}
          key={iframeSrc || source?.url || "empty"}
          src={iframeSrc}
          className="absolute inset-0 h-full w-full border-0 bg-black"
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="origin-when-cross-origin"
          onLoad={() => {
            onLoadingChange(false)
            setTimeout(() => {
              postEmbedCommand("setMuted", muted)
              postEmbedCommand("setVolume", volume)
              postEmbedCommand("setPlaybackRate", playbackRate)
              postEmbedCommand("play")
            }, 150)
          }}
        />
      ) : null}
    </div>
  )
})
