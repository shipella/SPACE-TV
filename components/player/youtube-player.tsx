"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { X, Maximize, Minimize } from "lucide-react"
import { enterPlayerImmersive, exitPlayerImmersive, lockPlayerLandscape, unlockPlayerOrientation } from "@/lib/player-orientation"

interface YouTubePlayerProps {
  videoId: string
  title: string
  onClose: () => void
}

export function YouTubePlayer({ videoId, title, onClose }: YouTubePlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const iframeSrc = useMemo(
    () => `https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&modestbranding=1&mute=0`,
    [videoId],
  )

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }
    document.addEventListener("fullscreenchange", handleFullscreenChange)
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange)
  }, [])

  useEffect(() => {
    void lockPlayerLandscape()
    void enterPlayerImmersive()

    return () => {
      void exitPlayerImmersive()
      void unlockPlayerOrientation()
    }
  }, [])

  const toggleFullscreen = async () => {
    if (!containerRef.current) return
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch { /* ignore */ }
  }

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[60] flex flex-col bg-black"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 safe-area-top">
        <button
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full"
          style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)" }}
        >
          <X className="h-5 w-5 text-white" />
        </button>
        <div className="flex-1 min-w-0 px-4">
          <p className="text-sm font-medium text-white truncate text-center">{title}</p>
          <p className="text-[10px] text-white/40 text-center">Trailer</p>
        </div>
        <button
          onClick={toggleFullscreen}
          className="flex h-10 w-10 items-center justify-center rounded-full"
          style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)" }}
        >
          {isFullscreen ? <Minimize className="h-5 w-5 text-white" /> : <Maximize className="h-5 w-5 text-white" />}
        </button>
      </div>

      {/* YouTube Embed */}
      <div className="flex-1 relative">
        <iframe
          key={iframeSrc}
          src={iframeSrc}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 w-full h-full"
        />
      </div>
    </div>
  )
}
