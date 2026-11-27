"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { resolvePreferredSource, type ResolveStreamState, type StreamSource } from "@/lib/stream/resolver"
import type { WatchItem } from "@/lib/streaming"

interface UseStreamSourceResult {
  source: StreamSource | null
  state: ResolveStreamState
  reload: () => Promise<void>
}

export function useStreamSource(watchItem: WatchItem | null, workerUrlOverride?: string | null): UseStreamSourceResult {
  const [source, setSource] = useState<StreamSource | null>(null)
  const [state, setState] = useState<ResolveStreamState>({ status: "idle" })
  const [attemptOffset, setAttemptOffset] = useState(0)

  const request = useMemo(
    () => watchItem ? {
      tmdbId: watchItem.tmdbId,
      mediaType: watchItem.mediaType,
      season: watchItem.season,
      episode: watchItem.episode,
      animeNumber: watchItem.animeNumber,
      animeVariant: watchItem.animeVariant,
      animeFallback: watchItem.animeFallback,
    } : null,
    [watchItem],
  )

  const load = useCallback(async (offset: number) => {
    if (!request) {
      setSource(null)
      setState({ status: "idle" })
      return
    }

    setState({ status: "resolving" })

    try {
      const nextSource = await resolvePreferredSource(request, offset)
      setState({ status: "loading-provider" })

      setSource(nextSource)
      setState({ status: "ready", source: nextSource })
    } catch (error) {
      setSource(null)
      setState({
        status: "error",
        message: error instanceof Error ? error.message : "No approved source available.",
      })
    }
  }, [request, workerUrlOverride])

  const reload = useCallback(async () => {
    if (!request) {
      await load(0)
      return
    }

    const nextOffset = request.mediaType === "anime" ? attemptOffset + 1 : attemptOffset
    setAttemptOffset(nextOffset)
    await load(nextOffset)
  }, [attemptOffset, load, request])

  useEffect(() => {
    setAttemptOffset(0)
    void load(0)
  }, [load, request])

  return { source, state, reload }
}
