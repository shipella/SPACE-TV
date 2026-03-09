"use client"

import { getProfilePlaylists, useProfileStore } from "@/store/use-profile-store"
import { GlassCard } from "@/components/ui/glass-card"
import { ArrowLeft, Link2, Trash2, Pencil, ToggleLeft, ToggleRight } from "lucide-react"
import Image from "next/image"
import { useMemo, useState } from "react"

interface M3UProfileScreenProps {
  onBack: () => void
}

export function M3UProfileScreen({ onBack }: M3UProfileScreenProps) {
  const { profiles, activeProfileId, setActiveProfile, removeProfile } = useProfileStore()
  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId),
    [profiles, activeProfileId]
  )

  const daysRemaining = useMemo(() => {
    if (!activeProfile) return 0
    // Simulate days remaining based on creation date (30 day cycles)
    const created = activeProfile.createdAt
    const now = Date.now()
    const elapsed = Math.floor((now - created) / (1000 * 60 * 60 * 24))
    return Math.max(0, 30 - elapsed)
  }, [activeProfile])

  const [useM3uLink, setUseM3uLink] = useState(true)

  return (
    <div className="flex flex-1 flex-col pb-24">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 pt-4 pb-4 safe-area-top">
        <button
          onClick={onBack}
          className="flex h-10 w-10 items-center justify-center rounded-full glass"
          aria-label="Go back"
        >
          <ArrowLeft className="h-5 w-5 text-foreground/60" />
        </button>
        <h1 className="text-base font-semibold text-foreground tracking-tight">M3u Profile</h1>
      </div>

      <div className="flex flex-col items-center px-5 gap-6">
        {/* App logo card */}
        <GlassCard intensity="medium" className="w-full max-w-sm p-6 flex flex-col items-center gap-3">
          <Image
            src="/images/spacetv-logo.jpg"
            alt="Space TV"
            width={80}
            height={80}
            className="rounded-xl"
            unoptimized
          />
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold tracking-tight text-foreground">SPACE</span>
            <span className="text-[8px] font-medium text-foreground/30 align-super">{"®"}</span>
          </div>
          <span className="text-[10px] tracking-[0.2em] uppercase text-foreground/25 font-medium -mt-1">TV</span>
        </GlassCard>

        {/* Link icon orb */}
        <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center pulse-glow -mt-2">
          <Link2 className="w-6 h-6 text-primary" />
        </div>

        {/* Profile card */}
        {activeProfile && (
          <GlassCard intensity="medium" className="w-full max-w-sm p-5">
            <div className="flex items-start justify-between mb-4">
              <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-bold text-foreground">{activeProfile.name}</h3>
                  <p className="text-xs text-foreground/30 mt-0.5 truncate">
                  {getProfilePlaylists(activeProfile)[0]?.url || activeProfile.server || "No URL set"}
                  </p>
                  <p className="text-[10px] text-foreground/20 mt-1">
                    {getProfilePlaylists(activeProfile).length} playlist(s) {activeProfile.epgUrl ? `• EPG ready` : "• No EPG"}
                  </p>
                </div>
              <div className="text-right shrink-0 ml-4">
                <span className="text-4xl font-bold text-foreground/90 leading-none">{daysRemaining}</span>
                <p className="text-[10px] text-foreground/30 mt-0.5">Days Remaining</p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-white/[0.06]">
              <button
                onClick={() => setUseM3uLink(!useM3uLink)}
                className="flex items-center gap-2"
              >
                {useM3uLink ? (
                  <ToggleRight className="w-8 h-8 text-primary" />
                ) : (
                  <ToggleLeft className="w-8 h-8 text-foreground/30" />
                )}
                <span className="text-xs text-foreground/50 font-medium">Login With M3u Link</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (activeProfile) {
                      removeProfile(activeProfile.id)
                    }
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-full glass"
                  aria-label="Delete profile"
                >
                  <Trash2 className="w-4 h-4 text-destructive/60" />
                </button>
                <button
                  className="flex h-10 w-10 items-center justify-center rounded-full glass"
                  aria-label="Edit profile"
                >
                  <Pencil className="w-4 h-4 text-foreground/40" />
                </button>
              </div>
            </div>
          </GlassCard>
        )}

        {/* Other profiles */}
        {profiles.filter((p) => p.id !== activeProfileId).length > 0 && (
          <div className="w-full max-w-sm">
            <h4 className="text-[10px] uppercase tracking-[0.15em] text-foreground/20 font-medium mb-2 px-1">
              Other Profiles
            </h4>
            {profiles
              .filter((p) => p.id !== activeProfileId)
              .map((p) => (
                <button
                  key={p.id}
                  onClick={() => setActiveProfile(p.id)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl glass mb-2 text-left transition-all hover:bg-white/[0.06]"
                >
                  <Link2 className="w-4 h-4 text-foreground/30 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground/70 truncate">{p.name}</p>
                    <p className="text-[10px] text-foreground/20 capitalize">{p.type}</p>
                  </div>
                </button>
              ))}
          </div>
        )}
      </div>
    </div>
  )
}
