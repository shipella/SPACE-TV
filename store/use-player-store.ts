import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import type { Channel, ParsedPlaylist } from "@/lib/m3u-parser"
import type { TMDBMovie, TMDBDetail } from "@/lib/tmdb"
import type { WatchItem } from "@/lib/streaming"

export type AppView = "home" | "detail" | "categories" | "settings" | "profile" | "search" | "browse" | "livetv" | "sports" | "vod" | "player" | "filmography" | "favorites"

export type BrowseSection = "new" | "movies" | "series" | "anime"
export type AppLanguage = "en" | "sw"

export function tmdbFavoriteKey(tmdbId: number, mediaType: "movie" | "tv"): string {
  return `tmdb:${tmdbId}:${mediaType}`
}
export type AutoCaptionLanguage = "off" | "en" | "sw"

export interface SelectedPerson {
  id: number
  name: string
  profile_path: string | null
}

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
  browseSection: BrowseSection
  browseTitle: string
  bufferSize: number
  streamReconnectEnabled: boolean
  autoNextEpisodeEnabled: boolean
  autoCaptionLanguage: AutoCaptionLanguage
  appLanguage: AppLanguage
  selectedPerson: SelectedPerson | null
  isTrailerPlaying: boolean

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
  toggleTmdbFavorite: (tmdbId: number, mediaType: "movie" | "tv") => void
  isTmdbFavorite: (tmdbId: number, mediaType: "movie" | "tv") => boolean
  addToRecentlyWatched: (channel: Channel) => void
  setActiveCategory: (category: string) => void
  setSelectedContent: (content: TMDBMovie | null) => void
  setSelectedDetail: (detail: TMDBDetail | null) => void
  setLoadingDetail: (loading: boolean) => void
  setSelectedPerson: (person: SelectedPerson | null) => void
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
  setIsTrailerPlaying: (playing: boolean) => void
  playStreaming: (item: WatchItem) => void
  playNextInQueue: () => void
  stopStreaming: () => void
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
  browseSection: "movies",
  browseTitle: "Movies",
  bufferSize: 60,
  streamReconnectEnabled: true,
  autoNextEpisodeEnabled: true,
  autoCaptionLanguage: "off",
  appLanguage: "en",
  selectedPerson: null,
  isTrailerPlaying: false,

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

  toggleTmdbFavorite: (tmdbId, mediaType) =>
    set((state) => {
      const key = tmdbFavoriteKey(tmdbId, mediaType)
      return {
        favorites: state.favorites.includes(key)
          ? state.favorites.filter((id) => id !== key)
          : [...state.favorites, key],
      }
    }),

  isTmdbFavorite: (tmdbId, mediaType) => get().favorites.includes(tmdbFavoriteKey(tmdbId, mediaType)),

  addToRecentlyWatched: (channel) =>
    set((state) => {
      const filtered = state.recentlyWatched.filter((c) => c.id !== channel.id)
      return { recentlyWatched: [channel, ...filtered].slice(0, 20) }
    }),

  setActiveCategory: (category) => set({ activeCategory: category }),
  setSelectedContent: (content) => set({ selectedContent: content }),
  setSelectedDetail: (detail) => set({ selectedDetail: detail }),
  setLoadingDetail: (loading) => set({ isLoadingDetail: loading }),
  setSelectedPerson: (person) => set({ selectedPerson: person }),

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
      browseSection: "movies",
      browseTitle: "Movies",
      selectedPerson: null,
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
  setIsTrailerPlaying: (playing) => set({ isTrailerPlaying: playing }),
  
  playStreaming: (item) => set({ 
    currentWatchItem: item, 
    isStreaming: true,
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
  }),
}))
