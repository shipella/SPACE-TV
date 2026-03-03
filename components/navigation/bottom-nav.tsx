"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { Home, Search, Heart, User, Tv } from "lucide-react"

export type NavTab = "home" | "search" | "favorites" | "profile" | "livetv"

interface BottomNavProps {
  activeTab: NavTab
  onTabChange: (tab: NavTab) => void
  isPlayerActive?: boolean
}

const tabs: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Home", icon: Home },
  { id: "livetv", label: "Live TV", icon: Tv },
  { id: "search", label: "Search", icon: Search },
  { id: "favorites", label: "Favorites", icon: Heart },
  { id: "profile", label: "Profile", icon: User },
]

export function BottomNav({ activeTab, onTabChange, isPlayerActive }: BottomNavProps) {
  const [hoveredTab, setHoveredTab] = useState<NavTab | null>(null)

  return (
    <nav
      className={cn(
        "fixed bottom-5 left-1/2 -translate-x-1/2 z-30 safe-area-bottom",
        isPlayerActive && "z-[45]"
      )}
      role="tablist"
      aria-label="Main navigation"
    >
      <div
        className="flex items-center justify-center gap-0 px-3 py-2.5 rounded-full"
        style={{
          background: "rgba(255, 255, 255, 0.04)",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          backdropFilter: "blur(40px)",
          WebkitBackdropFilter: "blur(40px)",
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.05)",
        }}
      >
        {tabs.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id
          const isHovered = hoveredTab === id

          return (
            <button
              key={id}
              role="tab"
              aria-selected={isActive}
              onClick={() => onTabChange(id)}
              onMouseEnter={() => setHoveredTab(id)}
              onMouseLeave={() => setHoveredTab(null)}
              onTouchStart={() => setHoveredTab(id)}
              onTouchEnd={() => setTimeout(() => setHoveredTab(null), 300)}
              className={cn(
                "relative flex items-center justify-center w-14 h-10 rounded-full transition-all duration-300",
                isActive
                  ? "text-foreground"
                  : "text-foreground/25 hover:text-foreground/50"
              )}
            >
              <Icon
                className={cn(
                  "h-5 w-5 transition-all duration-300",
                  isActive && "icon-glow-active scale-110",
                  isHovered && !isActive && "icon-hover-glow scale-105"
                )}
              />
              {/* Active indicator dot */}
              {isActive && (
                <div className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-primary" />
              )}
              <span className="sr-only">{label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
