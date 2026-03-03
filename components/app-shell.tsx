"use client"

import { useState, useCallback, useMemo } from "react"
import { SpaceTvLoading } from "@/components/space-tv-loading"
import { LoginScreen } from "@/components/auth/login-screen"
import { HomeScreen } from "@/components/home/home-screen"
import { LiveTVScreen } from "@/components/livetv/live-tv-screen"
import { ContentDetail } from "@/components/detail/content-detail"
import { SettingsScreen } from "@/components/settings/settings-screen"
import { M3UProfileScreen } from "@/components/profile/m3u-profile-screen"
import { SearchScreen } from "@/components/search/search-screen"
import { CategoriesDrawer } from "@/components/categories/categories-drawer"
import { VideoPlayer } from "@/components/player/video-player"
import { StreamingPlayer } from "@/components/player/streaming-player"
import { BottomNav, type NavTab } from "@/components/navigation/bottom-nav"
import { AuroraBackground } from "@/components/ui/aurora-background"
import { usePlayerStore, type AppView } from "@/store/use-player-store"
import { useProfileStore } from "@/store/use-profile-store"
import type { Channel } from "@/lib/m3u-parser"

type AppScreen = "startup" | "login" | "app"

export function AppShell() {
  const [screen, setScreen] = useState<AppScreen>("startup")
  const [activeTab, setActiveTab] = useState<NavTab>("home")
  const [playerChannel, setPlayerChannel] = useState<Channel | null>(null)
  const [categoriesOpen, setCategoriesOpen] = useState(false)

  const {
    setCurrentChannel,
    playlist,
    setActiveCategory,
    currentView,
    navigateTo,
    goBack,
    currentWatchItem,
    isStreaming,
    stopStreaming,
  } = usePlayerStore()
  const activeProfile = useProfileStore((s) => s.activeProfileId)

  const handleStartupComplete = useCallback(() => {
    if (activeProfile) setScreen("app")
    else setScreen("login")
  }, [activeProfile])

  const handleLogin = useCallback(() => setScreen("app"), [])
  const handleLogout = useCallback(() => setScreen("login"), [])

  const handlePlayChannel = useCallback((channel: Channel) => {
    setCurrentChannel(channel)
    setPlayerChannel(channel)
  }, [setCurrentChannel])

  const handleClosePlayer = useCallback(() => setPlayerChannel(null), [])

  const currentChannelList = useMemo(() => playlist?.channels || [], [playlist])
  const currentIndex = useMemo(() => {
    if (!playerChannel) return -1
    return currentChannelList.findIndex((c) => c.id === playerChannel.id)
  }, [playerChannel, currentChannelList])

  const handleNextChannel = useCallback(() => {
    if (currentIndex >= 0 && currentIndex < currentChannelList.length - 1) {
      const next = currentChannelList[currentIndex + 1]
      setCurrentChannel(next)
      setPlayerChannel(next)
    }
  }, [currentIndex, currentChannelList, setCurrentChannel])

  const handlePrevChannel = useCallback(() => {
    if (currentIndex > 0) {
      const prev = currentChannelList[currentIndex - 1]
      setCurrentChannel(prev)
      setPlayerChannel(prev)
    }
  }, [currentIndex, currentChannelList, setCurrentChannel])

  const handleTabChange = useCallback((tab: NavTab) => {
    setActiveTab(tab)
    if (tab === "home") navigateTo("home")
    else if (tab === "livetv") navigateTo("livetv")
    else if (tab === "search") navigateTo("search")
    else if (tab === "favorites") {
      setActiveCategory("Favorites")
      navigateTo("home")
    }
    else if (tab === "profile") navigateTo("profile")
  }, [setActiveCategory, navigateTo])

  const handleOpenCategories = useCallback(() => setCategoriesOpen(true), [])
  const handleOpenSettings = useCallback(() => {
    setActiveTab("profile")
    navigateTo("settings")
  }, [navigateTo])
  const handleOpenSearch = useCallback(() => {
    setActiveTab("search")
    navigateTo("search")
  }, [navigateTo])
  const handleOpenProfile = useCallback(() => navigateTo("profile"), [navigateTo])

  const handleBack = useCallback(() => {
    goBack()
    setActiveTab("home")
  }, [goBack])

  const handleSelectCategory = useCallback((category: string) => {
    setActiveCategory(category)
  }, [setActiveCategory])

  // Startup
  if (screen === "startup") {
    return <SpaceTvLoading onComplete={handleStartupComplete} />
  }

  // Login
  if (screen === "login") {
    return (
      <>
        <AuroraBackground />
        <LoginScreen onLogin={handleLogin} />
      </>
    )
  }

  // Main app
  const renderContent = () => {
    switch (currentView) {
      case "detail":
        return <ContentDetail />
      case "settings":
        return (
          <SettingsScreen
            onLogout={handleLogout}
            onOpenProfile={handleOpenProfile}
            onBack={handleBack}
          />
        )
      case "profile":
        return <M3UProfileScreen onBack={handleBack} />
      case "search":
        return <SearchScreen onBack={handleBack} />
      case "livetv":
        return <LiveTVScreen onPlayChannel={handlePlayChannel} onBack={handleBack} />
      case "home":
      default:
        return (
          <HomeScreen
            onPlayChannel={handlePlayChannel}
            onOpenCategories={handleOpenCategories}
            onOpenSettings={handleOpenSettings}
            onOpenSearch={handleOpenSearch}
          />
        )
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Aurora background - always visible */}
      <AuroraBackground />

      {renderContent()}

      {/* Bottom nav - hidden during video playback */}
      {!playerChannel && !isStreaming && (
        <BottomNav
          activeTab={activeTab}
          onTabChange={handleTabChange}
          isPlayerActive={false}
        />
      )}

      {/* Categories drawer */}
      <CategoriesDrawer
        open={categoriesOpen}
        onClose={() => setCategoriesOpen(false)}
        onSelectCategory={handleSelectCategory}
      />

      {/* IPTV Video player overlay */}
      {playerChannel && (
        <VideoPlayer
          channel={playerChannel}
          onClose={handleClosePlayer}
          onNextChannel={currentIndex < currentChannelList.length - 1 ? handleNextChannel : undefined}
          onPrevChannel={currentIndex > 0 ? handlePrevChannel : undefined}
        />
      )}

      {/* Streaming player overlay */}
      {isStreaming && currentWatchItem && (
        <StreamingPlayer
          watchItem={currentWatchItem}
          onClose={stopStreaming}
        />
      )}
    </div>
  )
}
