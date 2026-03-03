import { create } from "zustand"
import type { Channel, ParsedPlaylist } from "@/lib/m3u-parser"
import type { TMDBMovie, TMDBDetail } from "@/lib/tmdb"
import type { WatchItem } from "@/lib/streaming"

export type AppView = "home" | "detail" | "categories" | "settings" | "profile" | "search" | "livetv" | "vod" | "player"

interface PlayerState {
  playlist: ParsedPlaylist | null
  isLoadingPlaylist: boolean
  playlistError: string | null
  currentChannel: Channel | null
  isPlaying: boolean
  isMuted: boolean
  isFullscreen: boolean
  isBuffering: boolean
  volume: number
  favorites: string[]
  recentlyWatched: Channel[]
  activeCategory: string
  selectedContent: TMDBMovie | null
  selectedDetail: TMDBDetail | null
  isLoadingDetail: boolean
  currentView: AppView
  previousView: AppView
  epgUrl: string
  isCasting: boolean
  castDeviceName: string | null
  viewMode: "grid" | "list"
  
  currentWatchItem: WatchItem | null
  isStreaming: boolean

  setPlaylist: (playlist: ParsedPlaylist) => void
  setLoadingPlaylist: (loading: boolean) => void
  setPlaylistError: (error: string | null) => void
  setCurrentChannel: (channel: Channel) => void
  setIsPlaying: (playing: boolean) => void
  setIsMuted: (muted: boolean) => void
  setIsFullscreen: (fullscreen: boolean) => void
  setIsBuffering: (buffering: boolean) => void
  setVolume: (volume: number) => void
  toggleFavorite: (channelId: string) => void
  isFavorite: (channelId: string) => boolean
  addToRecentlyWatched: (channel: Channel) => void
  setActiveCategory: (category: string) => void
  setSelectedContent: (content: TMDBMovie | null) => void
  setSelectedDetail: (detail: TMDBDetail | null) => void
  setLoadingDetail: (loading: boolean) => void
  navigateTo: (view: AppView) => void
  goBack: () => void
  clearRecentlyWatched: () => void
  clearState: () => void
  setEpgUrl: (url: string) => void
  setIsCasting: (casting: boolean) => void
  setCastDeviceName: (name: string | null) => void
  setViewMode: (mode: "grid" | "list") => void
  playStreaming: (item: WatchItem) => void
  stopStreaming: () => void
}

export const usePlayerStore = create<PlayerState>((set, get) => ({
  playlist: null,
  isLoadingPlaylist: false,
  playlistError: null,
  currentChannel: null,
  isPlaying: false,
  isMuted: false,
  isFullscreen: false,
  isBuffering: false,
  volume: 1,
  favorites: [],
  recentlyWatched: [],
  activeCategory: "All",
  selectedContent: null,
  selectedDetail: null,
  isLoadingDetail: false,
  currentView: "home" as AppView,
  previousView: "home" as AppView,
  epgUrl: "",
  isCasting: false,
  castDeviceName: null,
  viewMode: "grid",
  currentWatchItem: null,
  isStreaming: false,

  setPlaylist: (playlist) => set({ playlist, playlistError: null }),
  setLoadingPlaylist: (loading) => set({ isLoadingPlaylist: loading }),
  setPlaylistError: (error) => set({ playlistError: error }),

  setCurrentChannel: (channel) => {
    set({ currentChannel: channel, isPlaying: true, isBuffering: true })
    get().addToRecentlyWatched(channel)
  },

  setIsPlaying: (playing) => set({ isPlaying: playing }),
  setIsMuted: (muted) => set({ isMuted: muted }),
  setIsFullscreen: (fullscreen) => set({ isFullscreen: fullscreen }),
  setIsBuffering: (buffering) => set({ isBuffering: buffering }),
  setVolume: (volume) => set({ volume }),

  toggleFavorite: (channelId) =>
    set((state) => ({
      favorites: state.favorites.includes(channelId)
        ? state.favorites.filter((id) => id !== channelId)
        : [...state.favorites, channelId],
    })),

  isFavorite: (channelId) => get().favorites.includes(channelId),

  addToRecentlyWatched: (channel) =>
    set((state) => {
      const filtered = state.recentlyWatched.filter((c) => c.id !== channel.id)
      return { recentlyWatched: [channel, ...filtered].slice(0, 20) }
    }),

  setActiveCategory: (category) => set({ activeCategory: category }),
  setSelectedContent: (content) => set({ selectedContent: content }),
  setSelectedDetail: (detail) => set({ selectedDetail: detail }),
  setLoadingDetail: (loading) => set({ isLoadingDetail: loading }),

  navigateTo: (view) =>
    set((state) => ({ currentView: view, previousView: state.currentView })),

  goBack: () =>
    set((state) => ({ currentView: state.previousView, previousView: "home" })),

  clearRecentlyWatched: () => set({ recentlyWatched: [] }),

  clearState: () =>
    set({
      playlist: null,
      currentChannel: null,
      isPlaying: false,
      favorites: [],
      recentlyWatched: [],
      activeCategory: "All",
      selectedContent: null,
      selectedDetail: null,
      currentView: "home",
      previousView: "home",
    }),

  setEpgUrl: (url) => set({ epgUrl: url }),
  setIsCasting: (casting) => set({ isCasting: casting }),
  setCastDeviceName: (name) => set({ castDeviceName: name }),
  setViewMode: (mode) => set({ viewMode: mode }),
  
  playStreaming: (item) => set({ 
    currentWatchItem: item, 
    isStreaming: true,
    currentView: "player",
    isPlaying: true 
  }),
  
  stopStreaming: () => set({ 
    currentWatchItem: null, 
    isStreaming: false,
    currentView: "home",
    isPlaying: false 
  }),
}))
