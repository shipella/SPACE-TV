"use client"

import { useEffect, useState, useMemo } from "react"
import { usePlayerStore } from "@/store/use-player-store"
import {
  getPersonDetails,
  tmdbImg,
  type PersonDetails,
  type PersonCredit,
  type TMDBMovie,
} from "@/lib/tmdb"
import Image from "next/image"
import { ArrowLeft, Star } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import {
  GlassIconButton,
  GlassSectionHeader,
  GlassChip,
} from "@/components/ui/liquid-glass"

function PersonSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-5 px-5 pb-28 pt-5 animate-pulse">
      <div className="flex items-center gap-4">
        <Skeleton className="h-10 w-10 rounded-full" />
        <Skeleton className="h-5 w-40 rounded-lg" />
      </div>
      <div className="flex flex-col items-center gap-4">
        <Skeleton className="h-32 w-32 rounded-full" />
        <Skeleton className="h-6 w-48 rounded-lg" />
        <Skeleton className="h-4 w-32 rounded-lg" />
      </div>
      <div className="flex gap-2 mt-4">
        <Skeleton className="h-10 w-20 rounded-full" />
        <Skeleton className="h-10 w-20 rounded-full" />
        <Skeleton className="h-10 w-20 rounded-full" />
      </div>
      <div className="grid grid-cols-3 gap-3 mt-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="aspect-[0.72] rounded-[22px]" />
        ))}
      </div>
    </div>
  )
}

type FilterType = "all" | "movie" | "tv"

export function PersonDetail() {
  const { selectedPerson, goBack, setSelectedContent, navigateTo } = usePlayerStore()
  const [details, setDetails] = useState<PersonDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<FilterType>("all")

  useEffect(() => {
    if (!selectedPerson) return
    setLoading(true)
    setError(null)
    getPersonDetails(selectedPerson.id)
      .then((d) => setDetails(d))
      .catch((e) => setError(e?.message || "Failed to load person details"))
      .finally(() => setLoading(false))
  }, [selectedPerson])

  const credits = useMemo(() => {
    if (!details?.combined_credits) return []
    const cast = details.combined_credits.cast || []
    const crew = details.combined_credits.crew || []
    const seen = new Set<number>()
    const merged: PersonCredit[] = []
    for (const c of [...cast, ...crew]) {
      if (!seen.has(c.id)) {
        seen.add(c.id)
        merged.push(c)
      }
    }
    const filtered = filter === "all" ? merged : merged.filter((c) => c.media_type === filter)
    filtered.sort((a, b) => {
      const popDiff = b.popularity - a.popularity
      if (popDiff !== 0) return popDiff
      const dateA = a.release_date || a.first_air_date || ""
      const dateB = b.release_date || b.first_air_date || ""
      return dateB.localeCompare(dateA)
    })
    return filtered
  }, [details, filter])

  const handleCreditPress = (credit: PersonCredit) => {
    const title = credit.title || credit.name || "Unknown"
    const movieObj: TMDBMovie = {
      id: credit.id,
      title,
      overview: "",
      poster_path: credit.poster_path,
      backdrop_path: null,
      vote_average: credit.vote_average,
      genre_ids: [],
      media_type: credit.media_type,
    }
    setSelectedContent(movieObj)
    navigateTo("detail")
  }

  if (!selectedPerson) return null

  const profileUrl = tmdbImg(selectedPerson.profile_path, "w342")
  const department = details?.known_for_department || "Acting"

  if (loading) return <PersonSkeleton />

  if (error) {
    return (
      <div className="flex flex-1 flex-col pb-28 overflow-y-auto">
        <div className="flex items-center gap-3 px-5 pt-5 safe-area-top">
          <GlassIconButton onClick={goBack} size="sm" aria-label="Go back">
            <ArrowLeft className="h-5 w-5 text-foreground" />
          </GlassIconButton>
          <span className="text-sm font-medium text-foreground/70 tracking-wide">
            Filmography
          </span>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-5">
          <p className="text-sm text-foreground/50">{error}</p>
          <GlassIconButton onClick={() => {
            setLoading(true)
            setError(null)
            getPersonDetails(selectedPerson.id)
              .then((d) => setDetails(d))
              .catch((e) => setError(e?.message || "Failed to load"))
              .finally(() => setLoading(false))
          }} aria-label="Retry">
            <span className="text-sm text-foreground/70">Retry</span>
          </GlassIconButton>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col pb-28 overflow-y-auto">
      {/* Header bar */}
      <div className="flex items-center gap-3 px-5 pt-5 safe-area-top">
        <GlassIconButton onClick={goBack} size="sm" aria-label="Go back">
          <ArrowLeft className="h-5 w-5 text-foreground" />
        </GlassIconButton>
        <span className="text-sm font-medium text-foreground/70 tracking-wide">
          Filmography
        </span>
      </div>

      {/* Actor header */}
      <div className="relative z-10 flex flex-col items-center gap-4 px-5 pt-6">
        <div className="relative h-32 w-32 overflow-hidden rounded-full border border-white/10 bg-black/20 shadow-2xl shadow-black/40">
          {profileUrl ? (
            <Image
              src={profileUrl}
              alt={selectedPerson.name}
              fill
              className="object-cover"
              sizes="128px"
              unoptimized
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-white/28">
              No Photo
            </div>
          )}
        </div>
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground leading-tight">
            {selectedPerson.name}
          </h1>
          <p className="mt-1 text-xs text-foreground/50 uppercase tracking-wider">
            {department}
          </p>
        </div>
        {details?.biography && (
          <p className="max-w-lg text-center text-xs leading-5 text-white/44 line-clamp-3">
            {details.biography}
          </p>
        )}
      </div>

      {/* Filter chips */}
      <div className="flex gap-2 px-5 pt-6">
        <GlassChip active={filter === "all"} onClick={() => setFilter("all")} className="whitespace-nowrap">
          All
        </GlassChip>
        <GlassChip active={filter === "movie"} onClick={() => setFilter("movie")} className="whitespace-nowrap">
          Movies
        </GlassChip>
        <GlassChip active={filter === "tv"} onClick={() => setFilter("tv")} className="whitespace-nowrap">
          TV Shows
        </GlassChip>
      </div>

      {/* Credits grid */}
      <div className="relative z-10 px-5 pt-4">
        {credits.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <p className="text-sm text-foreground/40">No filmography found</p>
          </div>
        ) : (
          <>
            <GlassSectionHeader
              title={`${filter === "all" ? "All" : filter === "movie" ? "Movies" : "TV Shows"}`}
              subtitle={`${credits.length} credits`}
              className="mb-3"
            />
            <div className="grid grid-cols-3 gap-3">
              {credits.map((credit) => {
                const posterUrl = tmdbImg(credit.poster_path, "w342")
                const title = credit.title || credit.name || "Unknown"
                const year = (credit.release_date || credit.first_air_date || "").split("-")[0]
                const role = credit.character || credit.job || ""

                return (
                  <button
                    key={`${credit.id}-${credit.media_type}`}
                    onClick={() => handleCreditPress(credit)}
                    className="text-left"
                  >
                    <div className="relative aspect-[0.72] overflow-hidden rounded-[22px] border border-white/8 bg-card/70 shadow-[0_16px_30px_rgba(0,0,0,0.28)] transition-transform duration-200 active:scale-[0.97]">
                      {posterUrl ? (
                        <Image
                          src={posterUrl}
                          alt={title}
                          fill
                          className="object-cover"
                          sizes="118px"
                          unoptimized
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center px-3 text-center text-[11px] text-white/40">
                          No Photo
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/34 via-transparent to-transparent" />
                    </div>
                    <div className="px-1 pt-2">
                      <div className="truncate text-[12px] font-medium text-white/92">{title}</div>
                      <div className="mt-1 flex items-center gap-1.5 text-[10px] text-white/52">
                        {year && <span>{year}</span>}
                        {credit.vote_average > 0 && (
                          <span className="flex items-center gap-0.5 text-amber-300">
                            <span className="text-white/28">&#183;</span>
                            <Star className="h-2.5 w-2.5 fill-amber-300 text-amber-300" />
                            {credit.vote_average.toFixed(1)}
                          </span>
                        )}
                      </div>
                      {role && (
                        <div className="mt-1 line-clamp-1 text-[10px] text-white/38">{role}</div>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
