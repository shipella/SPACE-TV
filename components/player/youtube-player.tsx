"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { Maximize, Minimize, X } from "lucide-react"
import { GlassIconButton } from "@/components/ui/liquid-glass"
import {
  enterPlayerImmersive,
  exitPlayerImmersive,
  lockPlayerLandscape,
  unlockPlayerOrientation,
} from "@/lib/player-orientation"

interface YouTubePlayerProps {
  videoId: string
  title: string
  onClose: () => void
  backdrop?: string | null
}

export function YouTubePlayer({ videoId, title, onClose, backdrop }: YouTubePlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)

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
      className="fixed inset-0 z-50 flex flex-col bg-[#03070f]"
    >
      {backdrop && (
        <Image
          src={backdrop}
          alt=""
          aria-hidden
          fill
          unoptimized
          sizes="100vw"
          className="absolute inset-0 scale-[1.06] object-cover opacity-40 blur-[3px]"
        />
      )}
      <div className="absolute inset-0 bg-[#03070f]/60" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(71,194,255,0.18),transparent_28%)] pointer-events-none" />

      {/* Glass top bar */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center px-5 pb-6 pt-5 safe-area-top">
        <GlassIconButton onClick={onClose} size="sm" className="h-11 w-11 border border-white/10 bg-white/[0.06] text-white/86">
          <X className="h-5 w-5" />
        </GlassIconButton>
        <div className="min-w-0 flex-1 px-4 text-center">
          <p className="truncate text-sm font-medium text-white/90">{title}</p>
          <p className="text-[11px] uppercase tracking-[0.2em] text-white/40">Trailer</p>
        </div>
        <GlassIconButton onClick={() => void toggleFullscreen()} size="sm" className="h-11 w-11 border border-white/10 bg-white/[0.06] text-white/86">
          {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
        </GlassIconButton>
      </div>

      {/* Full-bleed YouTube embed */}
      <div className="absolute inset-0">
        <iframe
          src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 h-full w-full border-0"
        />
      </div>

      {/* Glass bottom control bar */}
      <div className="absolute inset-x-0 bottom-0 z-20 rounded-t-[30px] border-t border-white/[0.08] bg-black/24 px-5 pb-8 pt-4 backdrop-blur-xl safe-area-bottom">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-white/92">{title}</div>
            <div className="mt-1 text-[11px] uppercase tracking-[0.2em] text-white/40">Trailer</div>
          </div>
          <GlassIconButton onClick={() => void toggleFullscreen()} size="sm" className="h-11 w-11 border border-white/10 bg-white/[0.06] text-white/86">
            {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
          </GlassIconButton>
        </div>
      </div>
    </div>
  )
}