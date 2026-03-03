"use client"

import { useEffect, useState, useCallback, useRef } from "react"
import { supabase } from "@/lib/supabase"
import { createWatchParty, joinWatchParty, leaveWatchParty, updateWatchPartyState } from "@/lib/user-data"
import {
  createWatchItem,
  type WatchItem,
} from "@/lib/streaming"
import { StreamingPlayer } from "@/components/player/streaming-player"
import {
  getMovieDetails,
  getTVDetails,
  tmdbImg,
  getTitle,
  type TMDBDetail,
} from "@/lib/tmdb"
import {
  Users,
  Copy,
  Check,
  X,
  Loader2,
  Send,
} from "lucide-react"

interface WatchPartyProps {
  tmdbId: number
  mediaType: "movie" | "tv"
  title: string
  poster?: string | null
  backdrop?: string | null
  season?: number
  episode?: number
  onClose: () => void
  onPlayMovie: (item: WatchItem) => void
}

interface ChatMessage {
  id: string
  userId: string
  username: string
  message: string
  timestamp: string
}

export function WatchParty({
  tmdbId,
  mediaType,
  title,
  poster,
  backdrop,
  season,
  episode,
  onClose,
  onPlayMovie,
}: WatchPartyProps) {
  const [roomId, setRoomId] = useState<string | null>(null)
  const [isJoining, setIsJoining] = useState(false)
  const [joinLink, setJoinLink] = useState("")
  const [copied, setCopied] = useState(false)
  const [participants, setParticipants] = useState<string[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [isHost, setIsHost] = useState(true)
  const [currentTime, setCurrentTime] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [showChat, setShowChat] = useState(true)
  const chatEndRef = useRef<HTMLDivElement>(null)

  const userId = typeof window !== "undefined" ? localStorage.getItem("spacetv_user_id") || "anonymous" : "anonymous"

  const handleCreateRoom = useCallback(async () => {
    setIsJoining(true)
    try {
      const newRoomId = await createWatchParty(tmdbId, mediaType, season, episode)
      setRoomId(newRoomId)
      setJoinLink(`${window.location.origin}?watchparty=${newRoomId}`)
      setIsHost(true)
      subscribeToRoom(newRoomId)
    } catch (err) {
      console.error("Failed to create room:", err)
    } finally {
      setIsJoining(false)
    }
  }, [tmdbId, mediaType, season, episode])

  const handleJoinRoom = useCallback(async (targetRoomId?: string) => {
    const idToJoin = targetRoomId || roomId
    if (!idToJoin) return

    setIsJoining(true)
    try {
      const success = await joinWatchParty(idToJoin)
      if (success) {
        setRoomId(idToJoin)
        setIsHost(false)
        subscribeToRoom(idToJoin)
      }
    } catch (err) {
      console.error("Failed to join room:", err)
    } finally {
      setIsJoining(false)
    }
  }, [roomId])

  const subscribeToRoom = useCallback((targetRoomId: string) => {
    const channel = supabase.channel(`watchparty:${targetRoomId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "watch_party_rooms",
          filter: `room_id=eq.${targetRoomId}`,
        },
        (payload) => {
          if (payload.new) {
            const newState = payload.new as { current_time: number; is_playing: boolean }
            setCurrentTime(newState.current_time)
            setIsPlaying(newState.is_playing)
          }
        }
      )
      .on(
        "broadcast",
        { event: "chat" },
        ({ payload }) => {
          setMessages((prev) => [...prev, payload])
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  const sendMessage = useCallback(async () => {
    if (!newMessage.trim() || !roomId) return

    const message: ChatMessage = {
      id: `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      userId,
      username: `User_${userId.substring(0, 4)}`,
      message: newMessage.trim(),
      timestamp: new Date().toISOString(),
    }

    await supabase.channel(`watchparty:${roomId}`).send({
      type: "broadcast",
      event: "chat",
      payload: message,
    })

    setMessages((prev) => [...prev, message])
    setNewMessage("")
  }, [newMessage, roomId, userId])

  const handleSyncPlayback = useCallback(async (time: number, playing: boolean) => {
    if (!roomId || !isHost) return
    await updateWatchPartyState(roomId, time, playing)
  }, [roomId, isHost])

  const handleCopyLink = useCallback(() => {
    navigator.clipboard.writeText(joinLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }, [joinLink])

  const handleStartWatching = useCallback(() => {
    const watchItem = createWatchItem(
      tmdbId,
      mediaType,
      title,
      poster,
      backdrop,
      season,
      episode
    )
    onPlayMovie(watchItem)
  }, [tmdbId, mediaType, title, poster, backdrop, season, episode, onPlayMovie])

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const wpParam = urlParams.get("watchparty")
    if (wpParam) {
      handleJoinRoom(wpParam)
    }
  }, [])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  if (!roomId) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90">
        <div className="bg-card rounded-2xl p-6 max-w-sm w-full mx-4 border border-white/10">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground">Watch Party</h3>
                <p className="text-xs text-foreground/50">Watch together</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-lg">
              <X className="w-5 h-5 text-foreground/50" />
            </button>
          </div>

          <div className="space-y-4">
            <button
              onClick={handleCreateRoom}
              disabled={isJoining}
              className="w-full py-3 px-4 rounded-xl bg-primary/20 border border-primary/30 text-primary font-medium flex items-center justify-center gap-2 hover:bg-primary/30 transition-colors disabled:opacity-50"
            >
              {isJoining ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <Users className="w-5 h-5" />
                  Create New Party
                </>
              )}
            </button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-card px-2 text-foreground/30">or join existing</span>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Enter room code..."
                value={joinLink}
                onChange={(e) => setRoomId(e.target.value)}
                className="flex-1 px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-foreground placeholder:text-foreground/30 text-sm"
              />
              <button
                onClick={() => handleJoinRoom()}
                disabled={!roomId || isJoining}
                className="px-4 py-3 rounded-xl bg-white/10 text-foreground hover:bg-white/20 transition-colors disabled:opacity-50"
              >
                Join
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex bg-black">
      <div className="flex-1 flex flex-col">
        <div className="flex-1 flex items-center justify-center bg-black">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-white mb-2">{title}</h2>
            {mediaType === "tv" && (
              <p className="text-white/60">Season {season}, Episode {episode}</p>
            )}
            <button
              onClick={handleStartWatching}
              className="mt-6 px-6 py-3 rounded-full bg-primary text-white font-medium hover:bg-primary/80 transition-colors"
            >
              Start Watching
            </button>
          </div>
        </div>
      </div>

      {showChat && (
        <div className="w-80 border-l border-white/10 flex flex-col bg-card/50">
          <div className="p-4 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-foreground">Watch Party</span>
            </div>
            <button onClick={() => setShowChat(false)} className="p-1 hover:bg-white/5 rounded">
              <X className="w-4 h-4 text-foreground/50" />
            </button>
          </div>

          <div className="p-3 border-b border-white/10">
            <button
              onClick={handleCopyLink}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-green-400" />
                  <span className="text-sm text-green-400">Link Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-foreground/60" />
                  <span className="text-sm text-foreground/60">Share Invite Link</span>
                </>
              )}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 ? (
              <p className="text-center text-sm text-foreground/30 py-8">
                No messages yet. Say hello!
              </p>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.userId === userId ? "items-end" : "items-start"
                  }`}
                >
                  <span className="text-[10px] text-foreground/40 mb-1">
                    {msg.username}
                  </span>
                  <div
                    className={`px-3 py-2 rounded-xl max-w-[80%] ${
                      msg.userId === userId
                        ? "bg-primary/20 text-foreground"
                        : "bg-white/10 text-foreground"
                    }`}
                  >
                    <p className="text-sm">{msg.message}</p>
                  </div>
                </div>
              ))
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="p-3 border-t border-white/10">
            <div className="flex gap-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder="Type a message..."
                className="flex-1 px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-foreground placeholder:text-foreground/30 text-sm"
              />
              <button
                onClick={sendMessage}
                disabled={!newMessage.trim()}
                className="p-2 rounded-lg bg-primary/20 text-primary hover:bg-primary/30 transition-colors disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {!showChat && (
        <button
          onClick={() => setShowChat(true)}
          className="absolute right-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-card border border-white/10"
        >
          <Users className="w-5 h-5 text-foreground/60" />
        </button>
      )}
    </div>
  )
}
