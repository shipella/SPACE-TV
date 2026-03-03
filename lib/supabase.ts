import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ""
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY || ""

export const supabase = createClient(supabaseUrl, supabaseKey)

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          username: string | null
          avatar: string | null
          created_at: string
        }
        Insert: {
          id?: string
          email: string
          username?: string | null
          avatar?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          email?: string
          username?: string | null
          avatar?: string | null
          created_at?: string
        }
      }
      watch_history: {
        Row: {
          id: string
          user_id: string
          tmdb_id: number
          media_type: "movie" | "tv"
          progress_seconds: number
          duration: number
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          tmdb_id: number
          media_type: "movie" | "tv"
          progress_seconds?: number
          duration?: number
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          tmdb_id?: number
          media_type?: "movie" | "tv"
          progress_seconds?: number
          duration?: number
          updated_at?: string
        }
      }
      favorites: {
        Row: {
          id: string
          user_id: string
          tmdb_id: number
          media_type: "movie" | "tv"
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          tmdb_id: number
          media_type: "movie" | "tv"
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          tmdb_id?: number
          media_type?: "movie" | "tv"
          created_at?: string
        }
      }
      watch_party_rooms: {
        Row: {
          room_id: string
          host_id: string
          tmdb_id: number
          media_type: "movie" | "tv"
          season: number | null
          episode: number | null
          current_time: number
          is_playing: boolean
          created_at: string
        }
        Insert: {
          room_id?: string
          host_id: string
          tmdb_id: number
          media_type: "movie" | "tv"
          season?: number | null
          episode?: number | null
          current_time?: number
          is_playing?: boolean
          created_at?: string
        }
        Update: {
          room_id?: string
          host_id?: string
          tmdb_id?: number
          media_type?: "movie" | "tv"
          season?: number | null
          episode?: number | null
          current_time?: number
          is_playing?: boolean
          created_at?: string
        }
      }
      watch_party_participants: {
        Row: {
          id: string
          room_id: string
          user_id: string
          joined_at: string
        }
        Insert: {
          id?: string
          room_id: string
          user_id: string
          joined_at?: string
        }
        Update: {
          id?: string
          room_id?: string
          user_id?: string
          joined_at?: string
        }
      }
    }
  }
}

export type User = Database["public"]["Tables"]["users"]["Row"]
export type WatchHistory = Database["public"]["Tables"]["watch_history"]["Row"]
export type Favorite = Database["public"]["Tables"]["favorites"]["Row"]
export type WatchPartyRoom = Database["public"]["Tables"]["watch_party_rooms"]["Row"]
export type WatchPartyParticipant = Database["public"]["Tables"]["watch_party_participants"]["Row"]
