"use client"

import { Pause, Play, RotateCcw } from "lucide-react"
import { GlassIconButton } from "@/components/ui/liquid-glass"

interface PlayerCenterControlsProps {
  isPlaying: boolean
  onTogglePlay: () => void
  onRewind: () => void
  onForward: () => void
}

export function PlayerCenterControls({ isPlaying, onTogglePlay, onRewind, onForward }: PlayerCenterControlsProps) {
  return (
    <div className="mb-6 flex items-center justify-center gap-7">
      <button onClick={onRewind} className="flex h-12 w-12 items-center justify-center rounded-full bg-white/8 text-white">
        <RotateCcw className="h-5 w-5" />
      </button>

      <GlassIconButton onClick={onTogglePlay} size="lg" aria-label={isPlaying ? "Pause" : "Play"} className="shadow-[0_0_30px_rgba(210,248,255,0.18)]">
        {isPlaying ? <Pause className="h-7 w-7" /> : <Play className="ml-0.5 h-7 w-7 fill-current" />}
      </GlassIconButton>

      <button onClick={onForward} className="flex h-12 w-12 items-center justify-center rounded-full bg-white/8 text-white">
        <RotateCcw className="h-5 w-5 scale-x-[-1]" />
      </button>
    </div>
  )
}
