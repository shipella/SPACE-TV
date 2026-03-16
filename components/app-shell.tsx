"use client"

import { useState, useCallback, useMemo, useEffect } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { SpaceTvLoading } from "@/components/space-tv-loading"
import { App as CapacitorApp } from "@capacitor/app"
import { LoginScreen } from "@/components/auth/login-screen"
import { BrowseScreen } from "@/components/browse/browse-screen"
import { HomeScreen } from "@/components/home/home-screen"
import { LiveTVScreen } from "@/components/livetv/live-tv-screen"
import { ContentDetail } from "@/components/detail/content-detail"
import { SettingsScreen } from "@/components/settings/settings-screen"
import { M3UProfileScreen } from "@/components/profile/m3u-profile-screen"
import { SearchScreen } from "@/components/search/search-screen"
import { VideoPlayer } from "@/components/player/video-player"
import { StreamingPlayer } from "@/components/player/streaming-player"
import { YouTubePlayer } from "@/components/player/youtube-player"
import { BottomNav, type NavTab } from "@/components/navigation/bottom-nav"
import { SportsScreen } from "@/components/sports/sports-screen"
import { Toaster } from "@/components/ui/toaster"
import { AuroraBackground } from "@/components/ui/aurora-background"
import { usePlayerStore } from "@/store/use-player-store"
import { useProfileStore } from "@/store/use-profile-store"
import { getPrimaryEpgUrl } from "@/lib/profile-playlists"
import type { Channel } from "@/lib/m3u-parser"

type AppScreen = "startup" | "login" | "app"

export function AppShell() {
  const [screen, setScreen] = useState<AppScreen>("startup")
  const [activeTab, setActiveTab] = useState<NavTab>("home")
  const [playerChannel, setPlayerChannel] = useState<Channel | null>(null)

  const {
    setCurrentChannel,
    playlist,
    currentView,
    navigateTo,
    goBack,
    currentWatchItem,
    isStreaming,
    currentTrailer,
    isTrailerPlaying,
    playNextInQueue,
    autoNextEpisodeEnabled,
    setEpgUrl,
    stopStreaming,
    stopTrailer,
    setSearchFavoritesOnly,
  } = usePlayerStore()
  const activeProfileId = useProfileStore((s) => s.activeProfileId)
  const activeProfile = useProfileStore((s) => s.getActiveProfile())

  const handleStartupComplete = useCallback(() => {
    if (activeProfileId) setScreen("app")
    else setScreen("login")
  }, [activeProfileId])

  const handleLogin = useCallback(() => setScreen("app"), [])
  const handleLogout = useCallback(() => setScreen("login"), [])

  const handlePlayChannel = useCallback((channel: Channel) => {
    setCurrentChannel(channel)
    setPlayerChannel(channel)
  }, [setCurrentChannel])

  const handleSelectPlayerChannel = useCallback((channel: Channel) => {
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
    else if (tab === "favorites") {
      setSearchFavoritesOnly(true)
      navigateTo("search")
    }
    else if (tab === "sports") navigateTo("sports")
    else if (tab === "settings") navigateTo("settings")
  }, [navigateTo, setSearchFavoritesOnly])

  const handleOpenSettings = useCallback(() => {
    setActiveTab("settings")
    navigateTo("settings")
  }, [navigateTo])
  const handleOpenSearch = useCallback(() => {
    setActiveTab("home")
    setSearchFavoritesOnly(false)
    navigateTo("search")
  }, [navigateTo, setSearchFavoritesOnly])
  const handleOpenFavorites = useCallback(() => {
    setActiveTab("favorites")
    setSearchFavoritesOnly(true)
    navigateTo("search")
  }, [navigateTo, setSearchFavoritesOnly])
  const handleOpenProfile = useCallback(() => navigateTo("profile"), [navigateTo])

  const handleBack = useCallback(() => {
    goBack()
    setActiveTab("home")
  }, [goBack])

  useEffect(() => {
    setEpgUrl(getPrimaryEpgUrl(activeProfile))
  }, [activeProfile, setEpgUrl])

  useEffect(() => {
    const originalOpen = window.open
    window.open = (() => null) as typeof window.open

    const handleBlankLinks = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null
      const link = target?.closest("a[target='_blank']") as HTMLAnchorElement | null
      if (link) {
        event.preventDefault()
        event.stopPropagation()
      }
    }

    document.addEventListener("click", handleBlankLinks, true)

    return () => {
      window.open = originalOpen
      document.removeEventListener("click", handleBlankLinks, true)
    }
  }, [])

  useEffect(() => {
    let removeListener: { remove: () => Promise<void> } | undefined

    CapacitorApp.addListener("backButton", async () => {
      if (playerChannel) {
        setPlayerChannel(null)
        return
      }

      if (isStreaming) {
        stopStreaming()
        return
      }

      if (isTrailerPlaying) {
        stopTrailer()
        return
      }

      if (currentView !== "home") {
        handleBack()
        return
      }

      await CapacitorApp.exitApp()
    }).then((listener) => {
      removeListener = listener
    }).catch(() => {})

    return () => {
      void removeListener?.remove()
    }
  }, [currentView, handleBack, isStreaming, isTrailerPlaying, playerChannel, stopStreaming, stopTrailer])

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
        return <SearchScreen onBack={handleBack} onPlayChannel={handlePlayChannel} />
      case "browse":
        return <BrowseScreen onBack={handleBack} />
      case "livetv":
        return <LiveTVScreen onPlayChannel={handlePlayChannel} onBack={handleBack} />
      case "sports":
        return <SportsScreen onPlayChannel={handlePlayChannel} />
      case "home":
      default:
        return (
          <HomeScreen
            onPlayChannel={handlePlayChannel}
            onOpenSettings={handleOpenSettings}
            onOpenSearch={handleOpenSearch}
            onOpenFavorites={handleOpenFavorites}
          />
        )
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Aurora background - always visible */}
      <AuroraBackground />

      <div className="flex flex-1 flex-col lg:pl-[248px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentView}
            initial={{ opacity: 0, y: 16, filter: "blur(16px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -12, filter: "blur(12px)" }}
            transition={{ type: "spring", stiffness: 180, damping: 22 }}
            className="flex flex-1 flex-col"
          >
            {renderContent()}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom nav - hidden during video playback */}
      {!playerChannel && !isStreaming && !isTrailerPlaying && (
        <BottomNav
          activeTab={activeTab}
          onTabChange={handleTabChange}
          isPlayerActive={false}
        />
      )}

      {/* IPTV Video player overlay */}
      {playerChannel && (
        <VideoPlayer
          channel={playerChannel}
          onClose={handleClosePlayer}
          onSelectChannel={handleSelectPlayerChannel}
          onNextChannel={currentIndex < currentChannelList.length - 1 ? handleNextChannel : undefined}
          onPrevChannel={currentIndex > 0 ? handlePrevChannel : undefined}
        />
      )}

      {/* Streaming player overlay */}
      {isStreaming && currentWatchItem && (
        <StreamingPlayer
          watchItem={currentWatchItem}
          onNextEpisode={autoNextEpisodeEnabled && currentWatchItem.queue?.length ? playNextInQueue : undefined}
          onClose={stopStreaming}
        />
      )}

      {isTrailerPlaying && currentTrailer && (
        <YouTubePlayer videoId={currentTrailer.videoId} title={currentTrailer.title} onClose={stopTrailer} />
      )}
      <Toaster />
    </div>
  )
}
