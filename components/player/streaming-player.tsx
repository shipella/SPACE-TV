"use client"

import { PlayerShell } from "@/components/player/PlayerShell"
import type { WatchItem } from "@/lib/streaming"

interface StreamingPlayerProps {
  watchItem: WatchItem
  onClose: () => void
  onNextEpisode?: () => void
  onStartWatchParty?: () => void
}

export function StreamingPlayer({ watchItem, onClose, onNextEpisode, onStartWatchParty }: StreamingPlayerProps) {
  return <PlayerShell watchItem={watchItem} onClose={onClose} onNextEpisode={onNextEpisode} onStartWatchParty={onStartWatchParty} />
}
