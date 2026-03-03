"use client"

import { useState } from "react"
import { GlassCard } from "@/components/ui/glass-card"
import { useProfileStore } from "@/store/use-profile-store"
import { usePlayerStore } from "@/store/use-player-store"
import {
  ArrowLeft,
  LogOut,
  User,
  Trash2,
  LayoutGrid,
  List,
  Link2,
  Tv2,
  Cast,
  Shield,
  Clock,
  Globe,
  ChevronRight,
  Bell,
  Download,
} from "lucide-react"

interface SettingsScreenProps {
  onLogout: () => void
  onOpenProfile: () => void
  onBack: () => void
}

export function SettingsScreen({ onLogout, onOpenProfile, onBack }: SettingsScreenProps) {
  const profile = useProfileStore((s) => s.getActiveProfile())
  const removeProfile = useProfileStore((s) => s.removeProfile)
  const clearState = usePlayerStore((s) => s.clearState)
  const { epgUrl, setEpgUrl, viewMode, setViewMode } = usePlayerStore()
  const [epgInput, setEpgInput] = useState(epgUrl)
  const [showEpgInput, setShowEpgInput] = useState(false)

  const handleLogout = () => {
    clearState()
    onLogout()
  }

  const handleSaveEpg = () => {
    setEpgUrl(epgInput)
    setShowEpgInput(false)
  }

  const settingsGroups = [
    {
      title: "Display",
      items: [
        {
          icon: LayoutGrid,
          label: "View List",
          action: (
            <div className="flex items-center rounded-xl glass overflow-hidden">
              <button
                onClick={() => setViewMode("grid")}
                className={`flex h-9 w-10 items-center justify-center transition-all ${
                  viewMode === "grid" ? "bg-white/[0.1] text-foreground" : "text-foreground/30"
                }`}
                aria-label="Grid view"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`flex h-9 w-10 items-center justify-center transition-all ${
                  viewMode === "list" ? "bg-white/[0.1] text-foreground" : "text-foreground/30"
                }`}
                aria-label="List view"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          ),
        },
      ],
    },
    {
      title: "Account",
      items: [
        {
          icon: User,
          label: "M3U Profile",
          onClick: onOpenProfile,
          chevron: true,
        },
        {
          icon: Link2,
          label: "EPG Guide URL",
          onClick: () => setShowEpgInput(!showEpgInput),
          subtitle: epgUrl || "Not set",
          chevron: true,
        },
      ],
    },
    {
      title: "Playback",
      items: [
        {
          icon: Cast,
          label: "Cast to Smart TV",
          subtitle: "Chromecast, AirPlay, DLNA",
          chevron: true,
        },
        {
          icon: Download,
          label: "Buffer Size",
          subtitle: "Auto",
          chevron: true,
        },
        {
          icon: Globe,
          label: "Subtitle Language",
          subtitle: "English",
          chevron: true,
        },
      ],
    },
    {
      title: "App",
      items: [
        {
          icon: Shield,
          label: "Parental Control",
          subtitle: "Off",
          chevron: true,
        },
        {
          icon: Bell,
          label: "Notifications",
          subtitle: "On",
          chevron: true,
        },
        {
          icon: Clock,
          label: "EPG Timeline",
          subtitle: epgUrl ? "Active" : "No EPG loaded",
          chevron: true,
        },
      ],
    },
    {
      title: "Data",
      items: [
        {
          icon: Trash2,
          label: "Clear Watch History",
          onClick: () => usePlayerStore.getState().clearRecentlyWatched(),
          destructive: true,
        },
      ],
    },
  ]

  return (
    <div className="flex flex-1 flex-col pb-28 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-4 pb-4 safe-area-top">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="flex h-10 w-10 items-center justify-center rounded-xl glass"
            aria-label="Go back"
          >
            <ArrowLeft className="h-5 w-5 text-foreground/60" />
          </button>
          <h1 className="text-lg font-bold text-foreground tracking-tight">Settings</h1>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-red-400/70 text-xs font-medium hover:bg-red-500/10 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          Logout
        </button>
      </div>

      <div className="flex flex-col gap-5 px-5">
        {settingsGroups.map((group) => (
          <div key={group.title}>
            <h3 className="text-[10px] uppercase tracking-[0.15em] text-foreground/25 font-semibold mb-2 px-1">
              {group.title}
            </h3>
            <div className="rounded-2xl glass-heavy overflow-hidden divide-y divide-white/[0.04]">
              {group.items.map((item) => (
                <button
                  key={item.label}
                  onClick={item.onClick}
                  className={`flex items-center gap-3 w-full px-4 py-3.5 text-left transition-all hover:bg-white/[0.04] active:bg-white/[0.06] ${
                    !item.onClick && !item.action ? "cursor-default" : ""
                  }`}
                  disabled={!item.onClick && !item.action}
                >
                  <item.icon className={`h-5 w-5 shrink-0 ${
                    (item as any).destructive ? "text-red-400/50" : "text-foreground/30"
                  }`} />
                  <div className="flex-1 min-w-0">
                    <span className={`text-sm font-medium ${
                      (item as any).destructive ? "text-red-400/70" : "text-foreground/70"
                    }`}>
                      {item.label}
                    </span>
                    {(item as any).subtitle && (
                      <p className="text-[11px] text-foreground/25 mt-0.5 truncate">{(item as any).subtitle}</p>
                    )}
                  </div>
                  {item.action || (
                    (item as any).chevron && <ChevronRight className="h-4 w-4 text-foreground/15 shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </div>
        ))}

        {/* EPG Input expandable */}
        {showEpgInput && (
          <GlassCard intensity="medium" className="p-4 animate-float-in">
            <label className="text-[10px] uppercase tracking-wider text-foreground/30 font-medium mb-2 block">
              EPG Guide URL (XMLTV)
            </label>
            <input
              type="url"
              value={epgInput}
              onChange={(e) => setEpgInput(e.target.value)}
              placeholder="http://example.com/epg.xml"
              className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.07] text-foreground text-sm placeholder:text-foreground/15 focus:outline-none focus:border-primary/30 transition-colors mb-3"
            />
            <div className="flex gap-2">
              <button
                onClick={handleSaveEpg}
                className="flex-1 py-2.5 rounded-xl bg-primary/15 border border-primary/25 text-primary text-sm font-semibold hover:bg-primary/25 transition-colors"
              >
                Save EPG
              </button>
              <button
                onClick={() => setShowEpgInput(false)}
                className="px-4 py-2.5 rounded-xl glass text-foreground/40 text-sm font-medium"
              >
                Cancel
              </button>
            </div>
          </GlassCard>
        )}

        {/* App info */}
        <div className="flex flex-col items-center gap-2 py-6 mt-2">
          <div className="flex items-baseline gap-0.5">
            <span className="text-xs font-bold text-foreground/15">SPACE</span>
            <span className="text-[7px] text-foreground/10 align-super">{"®"}</span>
            <span className="text-[8px] tracking-[0.15em] uppercase text-foreground/10 ml-1">TV</span>
          </div>
          <span className="text-[10px] text-foreground/10">Version 1.3.0</span>
          <span className="text-[9px] tracking-[0.25em] uppercase text-foreground/[0.06] font-medium mt-1">
            Designed by Brian Shipella
          </span>
        </div>
      </div>
    </div>
  )
}
