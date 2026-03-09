import type { AppLanguage } from "@/store/use-player-store"

const dictionary = {
  en: {
    home: "Home",
    liveTv: "Live TV",
    search: "Search",
    sports: "Sports",
    settings: "Settings",
    searchPlaceholder: "Movies, series, shows...",
    searchChannelsPlaceholder: "Search channels or groups",
    tmdbBrowser: "TMDB Browser",
    favorites: "Favorites",
    favoriteChannels: "Favorite Channels",
    favoriteTitles: "Favorite Titles",
    noFavorites: "No favorites yet",
    settingsTitle: "Settings",
    language: "App Language",
    english: "English",
    swahili: "Kiswahili",
    grid: "Grid",
    list: "List",
  },
  sw: {
    home: "Nyumbani",
    liveTv: "TV Moja kwa Moja",
    search: "Tafuta",
    sports: "Michezo",
    settings: "Mipangilio",
    searchPlaceholder: "Filamu, vipindi, maonyesho...",
    searchChannelsPlaceholder: "Tafuta chaneli au makundi",
    tmdbBrowser: "Kivinjari cha TMDB",
    favorites: "Vipendwa",
    favoriteChannels: "Chaneli Pendwa",
    favoriteTitles: "Majina Pendwa",
    noFavorites: "Hakuna vipendwa bado",
    settingsTitle: "Mipangilio",
    language: "Lugha ya App",
    english: "Kiingereza",
    swahili: "Kiswahili",
    grid: "Gridi",
    list: "Orodha",
  },
} as const

export type AppCopyKey = keyof typeof dictionary.en

export function t(language: AppLanguage, key: AppCopyKey) {
  return dictionary[language][key]
}
