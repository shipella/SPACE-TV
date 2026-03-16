import { create } from "zustand"

export interface PlaylistSource {
  id: string
  name: string
  url: string
  content?: string
}

export interface Profile {
  id: string
  name: string
  type: "m3u" | "xtream"
  playlists?: PlaylistSource[]
  m3uUrl?: string
  epgUrl?: string
  server?: string
  username?: string
  password?: string
  createdAt: number
  lastUsed: number
}

const STORAGE_KEY = "spacetv_profiles"
const ACTIVE_PROFILE_KEY = "spacetv_active_profile"

function createPlaylistSource(url: string, name?: string, id?: string, content?: string): PlaylistSource {
  return {
    id: id || `playlist-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: name || `Playlist ${new Date().toLocaleDateString()}`,
    url,
    content,
  }
}

function normalizeProfile(profile: Profile): Profile {
  const playlists = profile.playlists && profile.playlists.length > 0
    ? profile.playlists
        .filter((playlist) => playlist.url?.trim())
        .map((playlist) => ({
          id: playlist.id || `playlist-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: playlist.name || "Playlist",
          url: playlist.url.trim(),
          content: playlist.content,
        }))
    : profile.m3uUrl?.trim()
      ? [createPlaylistSource(profile.m3uUrl.trim(), profile.name)]
      : []

  return {
    ...profile,
    playlists,
    m3uUrl: playlists[0]?.url,
    epgUrl: profile.epgUrl || "",
  }
}

function loadFromStorage(): { profiles: Profile[]; activeProfileId: string | null } {
  if (typeof window === "undefined") return { profiles: [], activeProfileId: null }

  try {
    const profilesJson = localStorage.getItem(STORAGE_KEY)
    const activeId = localStorage.getItem(ACTIVE_PROFILE_KEY)
    const parsedProfiles = profilesJson ? (JSON.parse(profilesJson) as Profile[]) : []
    return {
      profiles: parsedProfiles.map(normalizeProfile),
      activeProfileId: activeId,
    }
  } catch {
    return { profiles: [], activeProfileId: null }
  }
}

function saveToStorage(profiles: Profile[], activeProfileId: string | null) {
  if (typeof window === "undefined") return

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles.map(normalizeProfile)))
    if (activeProfileId) {
      localStorage.setItem(ACTIVE_PROFILE_KEY, activeProfileId)
    } else {
      localStorage.removeItem(ACTIVE_PROFILE_KEY)
    }
  } catch {
    // Ignore storage errors
  }
}

interface ProfileState {
  profiles: Profile[]
  activeProfileId: string | null
  addProfile: (profile: Profile) => void
  removeProfile: (id: string) => void
  setActiveProfile: (id: string) => void
  getActiveProfile: () => Profile | undefined
  updateProfile: (id: string, updates: Partial<Profile>) => void
  addPlaylistToProfile: (profileId: string, playlist: { name?: string; url: string; content?: string }) => void
  removePlaylistFromProfile: (profileId: string, playlistId: string) => void
  updateProfileEpg: (profileId: string, epgUrl: string) => void
}

export function getProfilePlaylists(profile?: Profile | null) {
  if (!profile) return []
  if (profile.playlists && profile.playlists.length > 0) return profile.playlists
  if (profile.type === "xtream" && profile.server && profile.username && profile.password) {
    const baseUrl = profile.server.replace(/\/$/, "")
    return [
      createPlaylistSource(
        `${baseUrl}/get.php?username=${encodeURIComponent(profile.username)}&password=${encodeURIComponent(profile.password)}&type=m3u_plus&output=ts`,
        profile.name,
        `${profile.id}-xtream`,
      ),
    ]
  }
  if (profile.m3uUrl?.trim()) return [createPlaylistSource(profile.m3uUrl.trim(), profile.name, `${profile.id}-legacy`)]
  return []
}

export const useProfileStore = create<ProfileState>((set, get) => {
  const stored = loadFromStorage()

  return {
    profiles: stored.profiles,
    activeProfileId: stored.activeProfileId,

    addProfile: (profile) =>
      set((state) => {
        const normalized = normalizeProfile(profile)
        const newProfiles = [...state.profiles, normalized]
        saveToStorage(newProfiles, normalized.id)
        return { profiles: newProfiles, activeProfileId: normalized.id }
      }),

    removeProfile: (id) =>
      set((state) => {
        const newProfiles = state.profiles.filter((profile) => profile.id !== id)
        const newActiveId = state.activeProfileId === id ? (newProfiles[0]?.id || null) : state.activeProfileId
        saveToStorage(newProfiles, newActiveId)
        return { profiles: newProfiles, activeProfileId: newActiveId }
      }),

    setActiveProfile: (id) => {
      set((state) => {
        saveToStorage(state.profiles, id)
        return { activeProfileId: id }
      })
    },

    getActiveProfile: () => {
      const state = get()
      return state.profiles.find((profile) => profile.id === state.activeProfileId)
    },

    updateProfile: (id, updates) =>
      set((state) => {
        const newProfiles = state.profiles.map((profile) =>
          profile.id === id ? normalizeProfile({ ...profile, ...updates }) : profile,
        )
        saveToStorage(newProfiles, state.activeProfileId)
        return { profiles: newProfiles }
      }),

    addPlaylistToProfile: (profileId, playlist) =>
      set((state) => {
        const newProfiles = state.profiles.map((profile) => {
          if (profile.id !== profileId) return profile

          const nextPlaylists = [
            ...getProfilePlaylists(profile),
            createPlaylistSource(playlist.url.trim(), playlist.name || `Playlist ${getProfilePlaylists(profile).length + 1}`, undefined, playlist.content),
          ]

          return normalizeProfile({
            ...profile,
            playlists: nextPlaylists,
            lastUsed: Date.now(),
          })
        })

        saveToStorage(newProfiles, state.activeProfileId)
        return { profiles: newProfiles }
      }),

    removePlaylistFromProfile: (profileId, playlistId) =>
      set((state) => {
        const newProfiles = state.profiles.map((profile) => {
          if (profile.id !== profileId) return profile

          const nextPlaylists = getProfilePlaylists(profile).filter((playlist) => playlist.id !== playlistId)
          return normalizeProfile({
            ...profile,
            playlists: nextPlaylists,
            m3uUrl: nextPlaylists[0]?.url,
            lastUsed: Date.now(),
          })
        })

        saveToStorage(newProfiles, state.activeProfileId)
        return { profiles: newProfiles }
      }),

    updateProfileEpg: (profileId, epgUrl) =>
      set((state) => {
        const newProfiles = state.profiles.map((profile) =>
          profile.id === profileId
            ? normalizeProfile({ ...profile, epgUrl: epgUrl.trim(), lastUsed: Date.now() })
            : profile,
        )
        saveToStorage(newProfiles, state.activeProfileId)
        return { profiles: newProfiles }
      }),
  }
})
