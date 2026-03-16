"use client"

import { X } from "lucide-react"
import { GlassIconButton } from "@/components/ui/liquid-glass"

interface PlayerTopBarProps {
  title: string
  subtitle?: string
  onClose: () => void
}

export function PlayerTopBar({ title, subtitle, onClose }: PlayerTopBarProps) {
  return (
    <div className="absolute inset-x-0 top-0 z-20 px-5 pb-6 pt-5 safe-area-top">
      <div className="flex items-center gap-3">
        <GlassIconButton onClick={onClose} size="sm" aria-label="Close player">
          <X className="h-5 w-5" />
        </GlassIconButton>
        <div className="min-w-0 flex-1 text-center">
          <div className="truncate text-sm font-semibold text-white">{title}</div>
          {subtitle ? <div className="mt-1 truncate text-[11px] uppercase tracking-[0.2em] text-white/40">{subtitle}</div> : null}
        </div>
        <div className="w-10" />
      </div>
    </div>
  )
}
