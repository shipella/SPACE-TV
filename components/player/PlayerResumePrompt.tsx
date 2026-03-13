"use client"

import { GlassButton, GlassCard } from "@/components/ui/liquid-glass"
import { formatClockTime } from "@/lib/stream/progress"

interface PlayerResumePromptProps {
  progressSeconds: number
  onResume: () => void
  onStartOver: () => void
}

export function PlayerResumePrompt({ progressSeconds, onResume, onStartOver }: PlayerResumePromptProps) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#050915]/74 px-5 backdrop-blur-sm">
      <GlassCard className="w-full max-w-sm rounded-[30px] p-6 text-center" intensity="strong">
        <div className="text-[11px] uppercase tracking-[0.22em] text-white/40">Continue watching</div>
        <div className="mt-3 text-xl font-semibold text-white">Resume from {formatClockTime(progressSeconds)}</div>
        <div className="mt-6 flex gap-3">
          <GlassButton onClick={onStartOver} variant="ghost" className="flex-1">
            Start over
          </GlassButton>
          <GlassButton onClick={onResume} variant="primary" className="flex-1">
            Resume
          </GlassButton>
        </div>
      </GlassCard>
    </div>
  )
}
