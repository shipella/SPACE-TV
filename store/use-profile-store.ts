import { create } from "zustand"

export interface Profile {
  id: string
  name: string
  type: "m3u" | "xtream"
  // M3U
  m3uUrl?: string
  // Xtream
  server?: string
  username?: string
  password?: string
  // Meta
  createdAt: number
  lastUsed: number
}

interface ProfileState {
  profiles: Profile[]
  activeProfileId: string | null
  addProfile: (profile: Profile) => void
  removeProfile: (id: string) => void
  setActiveProfile: (id: string) => void
  getActiveProfile: () => Profile | undefined
}

export const useProfileStore = create<ProfileState>((set, get) => ({
  profiles: [],
  activeProfileId: null,

  addProfile: (profile) =>
    set((state) => ({
      profiles: [...state.profiles, profile],
      activeProfileId: profile.id,
    })),

  removeProfile: (id) =>
    set((state) => ({
      profiles: state.profiles.filter((p) => p.id !== id),
      activeProfileId: state.activeProfileId === id ? null : state.activeProfileId,
    })),

  setActiveProfile: (id) => set({ activeProfileId: id }),

  getActiveProfile: () => {
    const state = get()
    return state.profiles.find((p) => p.id === state.activeProfileId)
  },
}))
