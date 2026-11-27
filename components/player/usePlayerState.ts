"use client"

import { useCallback, useEffect, useRef, useState } from "react"

export interface PlayerQualityOption {
  label: string
  value: number
}

interface UsePlayerStateOptions {
  autoHideDelay?: number
  embed?: boolean
}

export function usePlayerState(options: UsePlayerStateOptions = {}) {
  const autoHideDelay = options.autoHideDelay ?? 3200
  const embed = options.embed ?? false
  const hideTimerRef = useRef<number | null>(null)

  const [showControls, setShowControls] = useState(true)
  const [showSettings, setShowSettings] = useState(false)
  const [showVolumeSlider, setShowVolumeSlider] = useState(false)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [isPlaying, setIsPlaying] = useState(true)
  const [isLoading, setIsLoading] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [buffered, setBuffered] = useState(0)
  const [qualities, setQualities] = useState<PlayerQualityOption[]>([{ label: "1080p", value: -1 }])
  const [selectedQuality, setSelectedQuality] = useState(-1)

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
  }, [])

  const scheduleHide = useCallback(() => {
    clearHideTimer()

    if ((!isPlaying && !embed) || showSettings || showVolumeSlider) {
      return
    }

    hideTimerRef.current = window.setTimeout(() => {
      setShowControls(false)
      setShowVolumeSlider(false)
    }, autoHideDelay)
  }, [autoHideDelay, clearHideTimer, embed, isPlaying, showSettings, showVolumeSlider])

  const registerInteraction = useCallback(() => {
    setShowControls(true)
    scheduleHide()
  }, [scheduleHide])

  const closePanels = useCallback(() => {
    setShowSettings(false)
    setShowVolumeSlider(false)
  }, [])

  const toggleSettings = useCallback(() => {
    setShowSettings((value) => !value)
    setShowVolumeSlider(false)
  }, [])

  const toggleVolumeSlider = useCallback(() => {
    setShowVolumeSlider((value) => !value)
    setShowSettings(false)
  }, [])

  useEffect(() => {
    scheduleHide()
    return clearHideTimer
  }, [clearHideTimer, scheduleHide])

  useEffect(() => {
    if (!showControls) {
      closePanels()
    }
  }, [closePanels, showControls])

  return {
    showControls,
    setShowControls,
    showSettings,
    setShowSettings,
    showVolumeSlider,
    setShowVolumeSlider,
    toggleSettings,
    toggleVolumeSlider,
    playbackRate,
    setPlaybackRate,
    isPlaying,
    setIsPlaying,
    isLoading,
    setIsLoading,
    isFullscreen,
    setIsFullscreen,
    currentTime,
    setCurrentTime,
    duration,
    setDuration,
    buffered,
    setBuffered,
    qualities,
    setQualities,
    selectedQuality,
    setSelectedQuality,
    registerInteraction,
    scheduleHide,
    closePanels,
  }
}
