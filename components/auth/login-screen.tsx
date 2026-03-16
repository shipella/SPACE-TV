"use client"

import { useState, useEffect, useRef } from "react"
import { useProfileStore, type Profile } from "@/store/use-profile-store"
import { GlassCard } from "@/components/ui/glass-card"
import { validatePlaylistSource } from "@/lib/profile-playlists"
import { Link2, ChevronRight, Loader2, Server, User, Lock, Radio } from "lucide-react"
import { getTrending, tmdbImg } from "@/lib/tmdb"
import Image from "next/image"

interface LoginScreenProps {
  onLogin: () => void
}

function BackdropMosaic() {
  const [posters, setPosters] = useState<string[]>([])

  useEffect(() => {
    getTrending("movie", "week")
      .then((movies) => {
        const paths = movies
          .map((m) => tmdbImg(m.poster_path, "w342"))
          .filter(Boolean)
          .slice(0, 12) as string[]
        setPosters(paths)
      })
      .catch(() => {})
  }, [])

  if (posters.length === 0) return null

  return (
    <div className="absolute inset-0 overflow-hidden opacity-15">
      <div className="grid grid-cols-4 gap-1 -rotate-6 scale-125 -translate-y-16">
        {posters.map((src, i) => (
          <div key={i} className="aspect-[2/3] relative rounded-lg overflow-hidden">
            <Image src={src} alt="" fill className="object-cover" sizes="25vw" unoptimized />
          </div>
        ))}
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-background/60 to-background" />
    </div>
  )
}

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [step, setStep] = useState<"welcome" | "form">("welcome")
  const [tab, setTab] = useState<"m3u" | "xtream">("m3u")
  const [m3uUrl, setM3uUrl] = useState("")
  const [epgUrl, setEpgUrl] = useState("")
  const [profileName, setProfileName] = useState("")
  const [server, setServer] = useState("")
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const { addProfile, profiles } = useProfileStore()

  const handleFileUpload = async (file?: File | null) => {
    if (!file) return
    const text = await file.text()
    if (!text.includes("#EXTM3U") && !text.includes("#EXTINF")) {
      setError("Invalid M3U file")
      return
    }

    const profile: Profile = {
      id: `profile-${Date.now()}`,
      name: profileName || file.name.replace(/\.[^.]+$/, "") || "Uploaded Playlist",
      type: "m3u",
      playlists: [
        {
          id: `playlist-${Date.now()}`,
          name: profileName || file.name.replace(/\.[^.]+$/, "") || "Playlist 1",
          url: `local-file://${file.name}`,
          content: text,
        },
      ],
      m3uUrl: `local-file://${file.name}`,
      epgUrl: epgUrl.trim(),
      createdAt: Date.now(),
      lastUsed: Date.now(),
    }
    addProfile(profile)
    onLogin()
  }

  const handleConnect = async () => {
    setIsLoading(true)
    setError("")
    try {
      if (tab === "m3u") {
        if (!m3uUrl.trim()) { setError("Please enter an M3U URL"); setIsLoading(false); return }
        
        const text = await validatePlaylistSource(m3uUrl.trim())
        const profile: Profile = {
          id: `profile-${Date.now()}`,
          name: profileName || "My Playlist",
          type: "m3u",
          playlists: [
              {
                id: `playlist-${Date.now()}`,
                name: profileName || "Playlist 1",
                url: m3uUrl.trim(),
                content: text,
              },
            ],
          m3uUrl: m3uUrl.trim(),
          epgUrl: epgUrl.trim(),
          createdAt: Date.now(),
          lastUsed: Date.now(),
        }
        addProfile(profile)
      } else {
        if (!server.trim() || !username.trim() || !password.trim()) { setError("All fields required"); setIsLoading(false); return }
        const baseUrl = server.replace(/\/$/, "")
        const apiUrl = `${baseUrl}/player_api.php?username=${username}&password=${password}`
        
        const res = await fetch(apiUrl)
        if (!res.ok) throw new Error("Authentication failed")
        const data = await res.json()
        
        if (!data || data.status === undefined) throw new Error("Authentication failed")
        
        const profile: Profile = {
          id: `profile-${Date.now()}`, name: profileName || username,
          type: "xtream", server: baseUrl, username, password, createdAt: Date.now(), lastUsed: Date.now(),
        }
        addProfile(profile)
      }
      onLogin()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connection failed")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="relative flex h-dvh w-full flex-col items-center overflow-hidden bg-background">
      <BackdropMosaic />

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 w-full max-w-sm">
        {step === "welcome" ? (
          <div className="flex flex-col items-center gap-8 animate-float-in w-full">
            {/* Brand */}
            <div className="flex flex-col items-center gap-2">
              <Image
                src="/images/spacetv-logo.png"
                alt="Space TV"
                width={56}
                height={56}
                className="rounded-xl mb-2"
                unoptimized
              />
              <div className="flex items-baseline gap-0.5">
                <span className="text-[48px] font-bold tracking-[-0.04em] text-foreground font-sans leading-none">
                  SPACE
                </span>
                <span className="text-[10px] font-medium tracking-wider text-foreground/40 align-super">
                  {"®"}
                </span>
              </div>
              <span className="text-xs tracking-[0.25em] uppercase text-foreground/30 font-medium">
                TV
              </span>
            </div>

            {/* Welcome copy */}
            <div className="flex flex-col items-center gap-3 text-center mt-2">
              <h1 className="text-[28px] leading-tight text-foreground text-balance">
                <span className="font-light">Welcome </span>
                <span className="text-foreground/40 font-light">to our</span>
                <br />
                <span className="font-bold">SPACE IPTV</span>
              </h1>
              <p className="text-[13px] text-foreground/35 leading-relaxed max-w-[240px]">
                with this application, you can watch your broadcasts using the link you receive ip tv service
              </p>
            </div>

            {/* CTA - Glassmorphism button */}
            <button
              onClick={() => setStep("form")}
              className="group relative flex items-center gap-3 px-8 py-4 rounded-full glass-heavy
                hover:bg-white/[0.10] active:scale-[0.97]
                transition-all duration-300 w-full max-w-[260px] justify-center mt-4 pulse-glow"
            >
              <Link2 className="w-5 h-5 text-primary" />
              <span className="text-sm font-semibold text-foreground tracking-wide">Add M3U Link</span>
            </button>

            {/* Saved profiles */}
            {profiles.length > 0 && (
              <div className="w-full space-y-2 mt-2">
                <span className="text-[10px] uppercase tracking-[0.15em] text-foreground/20 font-medium px-1">
                  Saved Profiles
                </span>
                {profiles.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => { useProfileStore.getState().setActiveProfile(p.id); onLogin() }}
                    className="flex w-full items-center gap-3 rounded-2xl glass p-3.5 text-left transition-all hover:bg-white/[0.07] active:scale-[0.98]"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                      <Radio className="h-4 w-4 text-primary/60" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{p.name}</p>
                      <p className="text-[11px] text-foreground/25 capitalize">{p.type}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-foreground/15 shrink-0" />
                  </button>
                ))}
              </div>
            )}

            <span className="text-[9px] tracking-[0.3em] uppercase text-foreground/10 font-medium mt-6">
              Version 1.2.1
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-5 animate-float-in w-full">
            <button
              onClick={() => setStep("welcome")}
              className="self-start flex items-center gap-1 text-xs text-foreground/40 hover:text-foreground/70 transition-colors"
            >
              <ChevronRight className="w-3.5 h-3.5 rotate-180" />
              Back
            </button>

            {/* Link icon orb */}
            <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center pulse-glow">
              <Link2 className="w-6 h-6 text-primary" />
            </div>

            {/* Tab selector */}
            <div className="flex w-full rounded-full glass p-1">
              {(["m3u", "xtream"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => { setTab(t); setError("") }}
                  className={`flex-1 py-2.5 rounded-full text-xs font-medium transition-all duration-200 ${
                    tab === t ? "bg-white/[0.10] text-foreground" : "text-foreground/35"
                  }`}
                >
                  {t === "m3u" ? "M3U URL" : "Xtream Codes"}
                </button>
              ))}
            </div>

            {/* Form */}
            <GlassCard intensity="medium" className="w-full p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] tracking-wider uppercase text-foreground/30 font-medium">
                  Profile Name
                </label>
                <input
                  type="text" value={profileName} onChange={(e) => setProfileName(e.target.value)}
                  placeholder="My IPTV"
                  className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.07]
                    text-foreground text-sm placeholder:text-foreground/15
                    focus:outline-none focus:border-primary/30 transition-colors"
                />
              </div>

              {tab === "m3u" ? (
                <>
                  <div className="space-y-1.5">
                    <label className="text-[10px] tracking-wider uppercase text-foreground/30 font-medium">
                      M3U Playlist URL
                    </label>
                    <input
                      type="url" value={m3uUrl} onChange={(e) => { setM3uUrl(e.target.value); setError("") }}
                      placeholder="http://example.com/playlist.m3u"
                      className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.07]
                        text-foreground text-sm placeholder:text-foreground/15
                        focus:outline-none focus:border-primary/30 transition-colors"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] tracking-wider uppercase text-foreground/30 font-medium">
                      EPG URL (optional)
                    </label>
                    <input
                      type="url" value={epgUrl} onChange={(e) => { setEpgUrl(e.target.value); setError("") }}
                      placeholder="http://example.com/epg.xml"
                      className="w-full px-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.07]
                        text-foreground text-sm placeholder:text-foreground/15
                        focus:outline-none focus:border-primary/30 transition-colors"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full rounded-full border border-white/[0.08] bg-white/[0.04] px-4 py-3 text-sm font-medium text-foreground/70 transition-all hover:bg-white/[0.08]"
                  >
                    Upload M3U File
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".m3u,.m3u8,text/plain,application/x-mpegURL"
                    className="hidden"
                    onChange={(event) => void handleFileUpload(event.target.files?.[0])}
                  />
                </>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <label className="text-[10px] tracking-wider uppercase text-foreground/30 font-medium">Server URL</label>
                    <div className="relative">
                      <Server className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground/15" />
                      <input type="url" value={server} onChange={(e) => setServer(e.target.value)}
                        placeholder="http://provider.com"
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.07] text-foreground text-sm placeholder:text-foreground/15 focus:outline-none focus:border-primary/30 transition-colors" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] tracking-wider uppercase text-foreground/30 font-medium">Username</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground/15" />
                      <input type="text" value={username} onChange={(e) => setUsername(e.target.value)}
                        placeholder="username"
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.07] text-foreground text-sm placeholder:text-foreground/15 focus:outline-none focus:border-primary/30 transition-colors" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] tracking-wider uppercase text-foreground/30 font-medium">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-foreground/15" />
                      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                        placeholder="password"
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/[0.04] border border-white/[0.07] text-foreground text-sm placeholder:text-foreground/15 focus:outline-none focus:border-primary/30 transition-colors" />
                    </div>
                  </div>
                </>
              )}

              {error && (
                <div className="rounded-xl bg-red-500/10 border border-red-500/15 px-3 py-2">
                  <p className="text-[11px] text-red-400/80">{error}</p>
                </div>
              )}

              <button
                onClick={handleConnect} disabled={isLoading}
                className="w-full py-3.5 rounded-full bg-primary/15 border border-primary/25
                  text-foreground font-semibold text-sm
                  hover:bg-primary/25 active:scale-[0.97] disabled:opacity-40
                  transition-all duration-200 flex items-center justify-center gap-2 mt-1"
              >
                {isLoading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Connecting...</>
                ) : (
                  <><Link2 className="w-4 h-4 text-primary" /> Login With M3U Link</>
                )}
              </button>
            </GlassCard>

            <span className="text-[9px] tracking-[0.3em] uppercase text-foreground/10 font-medium mt-1">
              Version 1.2.1
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
