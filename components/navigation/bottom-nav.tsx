"use client"

import Image from "next/image"
import { Heart, House, Settings2, Trophy, Tv2 } from "lucide-react"
import { LimelightNav, type NavItem } from "@/components/ui/limelight-nav"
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
  const mobileNavItems: NavItem[] = tabs.map(({ id, labelKey, icon: Icon }) => ({
    id,
    label: t(appLanguage, labelKey),
    icon: <Icon className={activeTab === id ? "text-white" : "text-white/74"} strokeWidth={2.1} />,
    onClick: () => onTabChange(id),
  }))
  const activeIndex = Math.max(0, tabs.findIndex((tab) => tab.id === activeTab))

  return (
    <>
      <nav
        className={cn("fixed inset-x-0 bottom-5 z-30 px-4 safe-area-bottom lg:hidden", isPlayerActive && "z-[45]")}
        aria-label="Main navigation"
      >
        <div className="mx-auto flex w-full max-w-[350px] justify-center">
          <LimelightNav
            items={mobileNavItems}
            defaultActiveIndex={activeIndex}
            onTabChange={(index) => onTabChange(tabs[index].id)}
            className="nav-dock-shell w-full justify-between rounded-[34px] border-white/10 bg-white/[0.06] px-1.5 shadow-[0_10px_35px_rgba(0,0,0,0.18)]"
            iconContainerClassName="flex-1"
          />
        </div>
      </nav>

      <nav className="fixed bottom-5 left-5 top-5 z-30 hidden w-[196px] lg:block" aria-label="Main navigation">
        <div className="flex h-full flex-col rounded-[30px] bg-white/[0.07] px-3 py-4 shadow-[0_14px_40px_rgba(0,0,0,0.22)] backdrop-blur-2xl">
          <div className="mb-7 flex items-center gap-3 px-2">
            <div className="relative h-11 w-11 overflow-hidden rounded-2xl border border-white/10 shadow-[0_0_30px_rgba(125,211,252,0.14)]">
              <Image src="/images/spacetv-logo.png" alt="Space TV" fill className="object-cover" unoptimized />
            </div>
            <div>
              <div className="text-[24px] font-extrabold tracking-[-0.08em] text-white">SPACE</div>
              <div className="text-[10px] uppercase tracking-[0.28em] text-white/36">premium deck</div>
            </div>
          </div>

          <LimelightNav
            items={mobileNavItems}
            defaultActiveIndex={activeIndex}
            onTabChange={(index) => onTabChange(tabs[index].id)}
            orientation="vertical"
            showLabels
            className="w-full flex-1 border-0 bg-transparent px-0 py-0 shadow-none"
            iconContainerClassName="w-full"
            limelightClassName="bg-white shadow-[0_0_16px_rgba(255,255,255,0.9)]"
          />
        </div>
      </nav>
    </>
  )
}
