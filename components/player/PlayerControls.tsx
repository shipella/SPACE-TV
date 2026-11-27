"use client"

import { AnimatePresence, motion } from "framer-motion"
import { Maximize, Minimize, Settings, Volume2, VolumeX } from "lucide-react"
import { GlassButton, GlassCard, GlassIconButton } from "@/components/ui/liquid-glass"
import { PlayerCenterControls } from "@/components/player/PlayerCenterControls"
import { PlayerProgressBar } from "@/components/player/PlayerProgressBar"
import { PlayerTopBar } from "@/components/player/PlayerTopBar"
import { formatClockTime } from "@/lib/stream/progress"
import type { PlayerQualityOption } from "@/components/player/usePlayerState"

interface PlayerControlsProps {
  visible: boolean
  passThrough?: boolean
  title: string
  subtitle?: string
  isPlaying: boolean
  isMuted: boolean
  volume: number
  currentTime: number
  duration: number
  buffered: number
  isFullscreen: boolean
  showSettings: boolean
  showVolumeSlider: boolean
  playbackRate: number
  qualities: PlayerQualityOption[]
  selectedQuality: number
  volumeControllable?: boolean
  onClose: () => void
  onTogglePlay: () => void
  onRewind: () => void
  onForward: () => void
  onVolumeChange: (volume: number) => void
  onToggleFullscreen: () => void
  onToggleSettings: () => void
  onToggleVolumeSlider: () => void
  onSeek: (time: number) => void
  onSeekStart: () => void
  onSeekEnd: () => void
  onPlaybackRateChange: (rate: number) => void
  onQualityChange: (quality: number) => void
  onClosePanels: () => void
}

export function PlayerControls({
  visible,
  passThrough = false,
  title,
  subtitle,
  isPlaying,
  isMuted,
  volume,
  currentTime,
  duration,
  buffered,
  isFullscreen,
  showSettings,
  showVolumeSlider,
  playbackRate,
  qualities,
  selectedQuality,
  volumeControllable = true,
  onClose,
  onTogglePlay,
  onRewind,
  onForward,
  onVolumeChange,
  onToggleFullscreen,
  onToggleSettings,
  onToggleVolumeSlider,
  onSeek,
  onSeekStart,
  onSeekEnd,
  onPlaybackRateChange,
  onQualityChange,
  onClosePanels,
}: PlayerControlsProps) {
  return (
    <>
      <AnimatePresence>
        {visible && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-black/82 via-black/28 to-black/42" />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {visible && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={passThrough ? "pointer-events-none absolute inset-0 z-30" : "absolute inset-0 z-30"}>
            <div className="pointer-events-auto">
              <PlayerTopBar title={title} subtitle={subtitle} onClose={onClose} />
            </div>

            {(showSettings || showVolumeSlider) && (
              <button type="button" className="absolute inset-0" onClick={onClosePanels} aria-label="Close player panels" />
            )}

            <div className="pointer-events-auto absolute inset-x-0 bottom-0 px-5 pb-6 pt-20 safe-area-bottom">
              <div className="mb-3 text-center text-sm text-white/52">{subtitle}</div>

              <PlayerCenterControls
                isPlaying={isPlaying}
                onTogglePlay={onTogglePlay}
                onRewind={onRewind}
                onForward={onForward}
              />

              <div className="rounded-[30px] bg-black/24 px-4 py-4 backdrop-blur-xl">
                <PlayerProgressBar
                  currentTime={currentTime}
                  duration={duration}
                  buffered={buffered}
                  onSeek={onSeek}
                  onSeekStart={onSeekStart}
                  onSeekEnd={onSeekEnd}
                />

                <div className="mt-2 flex items-center justify-between text-xs text-white/58">
                  <span>{formatClockTime(currentTime)}</span>
                  <span>{formatClockTime(duration)}</span>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <div className="relative flex items-center gap-2">
                    <GlassIconButton onClick={onToggleVolumeSlider} size="sm" aria-label="Adjust volume">
                      {isMuted || volume === 0 ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                    </GlassIconButton>

                    <AnimatePresence>
                      {showVolumeSlider && (
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 8 }}
                          className="absolute bottom-14 left-0 z-40 w-40 rounded-[24px] bg-[#07111d]/92 p-3 backdrop-blur-2xl"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <div className="mb-2 text-[11px] uppercase tracking-[0.2em] text-white/40">Volume</div>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.01}
                            value={isMuted ? 0 : volume}
                            disabled={!volumeControllable}
                            onChange={(event) => onVolumeChange(Number(event.target.value))}
                            className={`glass-slider w-full${volumeControllable ? "" : " opacity-40 cursor-not-allowed"}`}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="flex items-center gap-2">
                    <GlassIconButton onClick={onToggleSettings} size="sm" aria-label="Playback settings">
                      <Settings className="h-5 w-5" />
                    </GlassIconButton>
                    <GlassIconButton onClick={onToggleFullscreen} size="sm" aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}>
                      {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
                    </GlassIconButton>
                  </div>
                </div>
              </div>
            </div>

            <AnimatePresence>
              {showSettings && (
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} className="pointer-events-auto absolute bottom-28 right-5 z-40 w-[280px]" onClick={(event) => event.stopPropagation()}>
                  <GlassCard className="rounded-[28px] p-4" intensity="strong">
                    <div className="text-[11px] uppercase tracking-[0.22em] text-white/38">Playback speed</div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {[0.5, 0.75, 1, 1.25, 1.5, 2].map((speed) => (
                        <GlassButton key={speed} onClick={() => onPlaybackRateChange(speed)} variant={playbackRate === speed ? "primary" : "ghost"} className="px-4 py-2 text-sm">
                          {speed}x
                        </GlassButton>
                      ))}
                    </div>

                    <div className="mt-5 text-[11px] uppercase tracking-[0.22em] text-white/38">Stream quality</div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {qualities.map((quality) => (
                        <GlassButton
                          key={`${quality.label}-${quality.value}`}
                          onClick={() => onQualityChange(quality.value)}
                          variant={selectedQuality === quality.value ? "primary" : "ghost"}
                          className="px-4 py-2 text-sm"
                        >
                          {quality.label}
                        </GlassButton>
                      ))}
                    </div>
                  </GlassCard>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
