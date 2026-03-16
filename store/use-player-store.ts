import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import type { Channel, ParsedPlaylist } from "@/lib/m3u-parser"
import type { TMDBMovie, TMDBDetail } from "@/lib/tmdb"
import type { WatchItem } from "@/lib/streaming"
import {
  DEFAULT_MOVIE_PROVIDER,
  DEFAULT_TV_PROVIDER,
  normalizeProviderPreference,
  type StreamProviderId,
} from "@/services/streamProviders"

export type AppView = "home" | "detail" | "categories" | "settings" | "profile" | "search" | "browse" | "livetv" | "sports" | "vod" | "player"

export type BrowseSection = "new" | "movies" | "series" | "anime"
export type AppLanguage = "en" | "sw"
export type AutoCaptionLanguage = "off" | "en" | "sw"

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
  currentTrailer: { videoId: string; title: string } | null
  isTrailerPlaying: boolean
  browseSection: BrowseSection
  browseTitle: string
  bufferSize: number
  streamReconnectEnabled: boolean
  autoNextEpisodeEnabled: boolean
  autoCaptionLanguage: AutoCaptionLanguage
  appLanguage: AppLanguage
  notifyReleaseAlerts: boolean
  streamWorkerUrl: string
  preferredMovieProvider: StreamProviderId
  preferredTvProvider: StreamProviderId
  searchFavoritesOnly: boolean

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
  setBrowseSection: (section: BrowseSection, title?: string) => void
  updateChannelStatus: (channelId: string, status: Channel["streamStatus"]) => void
  setBufferSize: (size: number) => void
  setStreamReconnectEnabled: (enabled: boolean) => void
  setAutoNextEpisodeEnabled: (enabled: boolean) => void
  setAutoCaptionLanguage: (language: AutoCaptionLanguage) => void
  setAppLanguage: (language: AppLanguage) => void
  setNotifyReleaseAlerts: (enabled: boolean) => void
  setStreamWorkerUrl: (url: string) => void
  setPreferredMovieProvider: (provider: StreamProviderId) => void
  setPreferredTvProvider: (provider: StreamProviderId) => void
  setSearchFavoritesOnly: (enabled: boolean) => void
  playStreaming: (item: WatchItem) => void
  playNextInQueue: () => void
  stopStreaming: () => void
  playTrailer: (videoId: string, title: string) => void
  stopTrailer: () => void
}

export const usePlayerStore = create<PlayerState>()(persist((set, get) => ({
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
  currentTrailer: null,
  isTrailerPlaying: false,
  browseSection: "movies",
  browseTitle: "Movies",
  bufferSize: 60,
  streamReconnectEnabled: true,
  autoNextEpisodeEnabled: true,
  autoCaptionLanguage: "off",
  appLanguage: "en",
  notifyReleaseAlerts: false,
  streamWorkerUrl: "",
  preferredMovieProvider: DEFAULT_MOVIE_PROVIDER,
  preferredTvProvider: DEFAULT_TV_PROVIDER,
  searchFavoritesOnly: false,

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
      currentTrailer: null,
      isTrailerPlaying: false,
      currentView: "home",
      previousView: "home",
      browseSection: "movies",
      browseTitle: "Movies",
    }),

  setEpgUrl: (url) => set({ epgUrl: url }),
  setIsCasting: (casting) => set({ isCasting: casting }),
  setCastDeviceName: (name) => set({ castDeviceName: name }),
  setViewMode: (mode) => set({ viewMode: mode }),
  setBrowseSection: (section, title) => set({ browseSection: section, browseTitle: title || section }),
  updateChannelStatus: (channelId, status) =>
    set((state) => {
      if (!state.playlist) return state

      return {
        playlist: {
          ...state.playlist,
          channels: state.playlist.channels.map((channel) =>
            channel.id === channelId ? { ...channel, streamStatus: status } : channel,
          ),
        },
      }
    }),
  setBufferSize: (size) => set({ bufferSize: size }),
  setStreamReconnectEnabled: (enabled) => set({ streamReconnectEnabled: enabled }),
  setAutoNextEpisodeEnabled: (enabled) => set({ autoNextEpisodeEnabled: enabled }),
  setAutoCaptionLanguage: (language) => set({ autoCaptionLanguage: language }),
  setAppLanguage: (language) => set({ appLanguage: language }),
  setNotifyReleaseAlerts: (enabled) => set({ notifyReleaseAlerts: enabled }),
  setStreamWorkerUrl: (url) => set({ streamWorkerUrl: url.trim() }),
  setPreferredMovieProvider: (provider) => set({ preferredMovieProvider: normalizeProviderPreference(provider) }),
  setPreferredTvProvider: (provider) => set({ preferredTvProvider: normalizeProviderPreference(provider) }),
  setSearchFavoritesOnly: (enabled) => set({ searchFavoritesOnly: enabled }),
  
  playStreaming: (item) => set({ 
    currentWatchItem: item, 
    isStreaming: true,
    currentTrailer: null,
    isTrailerPlaying: false,
    currentView: "player",
    isPlaying: true 
  }),

  playNextInQueue: () =>
    set((state) => {
      const queue = state.currentWatchItem?.queue || []
      if (queue.length === 0) return state

      const [nextItem, ...remaining] = queue

      return {
        currentWatchItem: {
          ...nextItem,
          queue: remaining,
        },
        isStreaming: true,
        currentView: "player",
        isPlaying: true,
      }
    }),
  
  stopStreaming: () => set({ 
    currentWatchItem: null, 
    isStreaming: false,
    currentView: "home",
    isPlaying: false 
  }),

  playTrailer: (videoId, title) => set({
    currentTrailer: { videoId, title },
    isTrailerPlaying: true,
    isStreaming: false,
    currentWatchItem: null,
  }),

  stopTrailer: () => set({
    currentTrailer: null,
    isTrailerPlaying: false,
  }),
}), {
  name: "spacetv-player-store",
  storage: createJSONStorage(() => localStorage),
    partialize: (state) => ({
      favorites: state.favorites,
      recentlyWatched: state.recentlyWatched,
      volume: state.volume,
      viewMode: state.viewMode,
    bufferSize: state.bufferSize,
    streamReconnectEnabled: state.streamReconnectEnabled,
      autoNextEpisodeEnabled: state.autoNextEpisodeEnabled,
      autoCaptionLanguage: state.autoCaptionLanguage,
      appLanguage: state.appLanguage,
      notifyReleaseAlerts: state.notifyReleaseAlerts,
      streamWorkerUrl: state.streamWorkerUrl,
      preferredMovieProvider: state.preferredMovieProvider,
      preferredTvProvider: state.preferredTvProvider,
      searchFavoritesOnly: state.searchFavoritesOnly,
    }),
  }))
