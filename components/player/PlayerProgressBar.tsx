"use client"

import { useMemo } from "react"

interface PlayerProgressBarProps {
  currentTime: number
  duration: number
  buffered: number
  onSeek: (time: number) => void
  onSeekStart?: () => void
  onSeekEnd?: () => void
}

export function PlayerProgressBar({ currentTime, duration, buffered, onSeek, onSeekStart, onSeekEnd }: PlayerProgressBarProps) {
  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0
  const bufferedProgress = duration > 0 ? Math.min(100, (buffered / duration) * 100) : 0

  const glowStyle = useMemo(
    () => ({ width: `${progress}%` }),
    [progress],
  )

  const bufferedStyle = useMemo(
    () => ({ width: `${bufferedProgress}%` }),
    [bufferedProgress],
  )

  return (
    <div className="relative flex h-7 items-center">
      <div className="absolute inset-x-0 h-1.5 rounded-full bg-white/12" />
      <div className="absolute inset-y-0 left-0 my-auto h-1.5 rounded-full bg-white/18" style={bufferedStyle} />
      <div className="absolute inset-y-0 left-0 my-auto h-1.5 rounded-full bg-white shadow-[0_0_16px_rgba(255,255,255,0.7)] transition-[width] duration-150" style={glowStyle} />
      <div
        className="absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border border-white/60 bg-white shadow-[0_0_18px_rgba(255,255,255,0.9)] transition-transform duration-150"
        style={{ left: `calc(${progress}% - 8px)` }}
      />
      <input
        type="range"
        min={0}
        max={Math.max(duration, 0)}
        step={0.1}
        value={Math.min(currentTime, duration || 0)}
        onPointerDown={onSeekStart}
        onPointerUp={onSeekEnd}
        onTouchEnd={onSeekEnd}
        onChange={(event) => onSeek(Number(event.target.value))}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </div>
  )
}
