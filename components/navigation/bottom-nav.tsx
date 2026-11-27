"use client"

import Image from "next/image"
import { motion } from "framer-motion"
import { Heart, House, Settings2, Trophy, Tv2 } from "lucide-react"
import { GlassBottomDock } from "@/components/ui/liquid-glass"
import { t } from "@/lib/app-language"
import { usePlayerStore } from "@/store/use-player-store"
import { cn } from "@/lib/utils"

export type NavTab = "home" | "livetv" | "favorites" | "sports" | "settings"

interface BottomNavProps {
  activeTab: NavTab
  onTabChange: (tab: NavTab) => void
  isPlayerActive?: boolean
}

const tabs: { id: NavTab; labelKey: "home" | "liveTv" | "favorites" | "sports" | "settings"; icon: typeof House }[] = [
  { id: "home", labelKey: "home", icon: House },
  { id: "livetv", labelKey: "liveTv", icon: Tv2 },
  { id: "favorites", labelKey: "favorites", icon: Heart },
  { id: "sports", labelKey: "sports", icon: Trophy },
  { id: "settings", labelKey: "settings", icon: Settings2 },
]

export function BottomNav({ activeTab, onTabChange, isPlayerActive }: BottomNavProps) {
  const appLanguage = usePlayerStore((state) => state.appLanguage)

  return (
    <>
      <nav
        className={cn("fixed inset-x-0 bottom-5 z-30 px-4 safe-area-bottom lg:hidden", isPlayerActive && "z-[45]")}
        aria-label="Main navigation"
      >
        <GlassBottomDock className="nav-dock-shell mx-auto flex w-full max-w-[350px] items-center justify-between gap-1 rounded-[34px] px-2 py-2">
          {tabs.map(({ id, labelKey, icon: Icon }) => {
            const isActive = activeTab === id
            const label = t(appLanguage, labelKey)

            return (
              <motion.button
                key={id}
                onClick={() => onTabChange(id)}
                whileHover={{ y: -1.5, scale: 1.02 }}
                whileTap={{ scale: 0.95 }}
                className={cn("nav-dock-tab relative flex min-w-0 flex-1 items-center justify-center rounded-[22px] px-1 py-1.5 text-center transition-all duration-300", isActive && "nav-dock-tab-active")}
                aria-label={label}
                aria-current={isActive ? "page" : undefined}
              >
                {isActive && (
                  <motion.span
                    layoutId="ios26-dock-selector"
                    className="nav-dock-selector absolute inset-0 rounded-[22px]"
                    transition={{ type: "spring", stiffness: 340, damping: 28 }}
                  />
                )}
                <Icon className={cn("relative z-10 h-[19px] w-[19px] transition-all duration-300", isActive ? "nav-dock-icon-active text-white" : "text-white/72")} strokeWidth={2.1} />
              </motion.button>
            )
          })}
        </GlassBottomDock>
      </nav>

      <nav className="desktop-nav-wrap fixed bottom-6 left-6 top-6 z-30 hidden w-[224px] lg:block" aria-label="Main navigation">
        <div className="desktop-nav-shell flex h-full flex-col rounded-[36px] px-4 py-5">
          <div className="mb-7 flex items-center gap-3 px-2">
            <div className="relative h-11 w-11 overflow-hidden rounded-2xl border border-white/10 shadow-[0_0_30px_rgba(125,211,252,0.14)]">
              <Image src="/images/spacetv-logo.jpg" alt="Space TV" fill className="object-cover" unoptimized />
            </div>
            <div>
              <div className="text-[24px] font-extrabold tracking-[-0.08em] text-white">SPACE</div>
              <div className="text-[10px] uppercase tracking-[0.28em] text-white/36">stream deck</div>
            </div>
          </div>

          <div className="space-y-2">
            {tabs.map(({ id, labelKey, icon: Icon }) => {
              const isActive = activeTab === id
              const label = t(appLanguage, labelKey)

              return (
                <button
                  key={id}
                  onClick={() => onTabChange(id)}
                  className={cn("desktop-nav-item flex w-full items-center gap-3 rounded-[22px] px-4 py-3.5 text-left transition-all duration-300", isActive && "desktop-nav-item-active")}
                  aria-label={label}
                  aria-current={isActive ? "page" : undefined}
                >
                  <span className={cn("flex h-10 w-10 items-center justify-center rounded-[16px] border border-white/8 bg-white/[0.04]", isActive && "bg-white/12") }>
                    <Icon className={cn("h-[18px] w-[18px]", isActive ? "icon-glow-active text-sky-100" : "text-white/62")} />
                  </span>
                  <span className={cn("text-sm font-medium", isActive ? "text-white" : "text-white/68")}>{label}</span>
                </button>
              )
            })}
          </div>

          <div className="mt-auto rounded-[28px] border border-white/8 bg-white/[0.04] p-4 text-white">
            <div className="text-[11px] uppercase tracking-[0.26em] text-sky-100/42">Immersive Mode</div>
            <div className="mt-2 text-lg font-semibold tracking-[-0.04em]">Glass navigation</div>
            <p className="mt-2 text-sm leading-6 text-white/50">Designed for tablets and TV layouts without losing the mobile dock feel.</p>
          </div>
        </div>
      </nav>
    </>
  )
}
