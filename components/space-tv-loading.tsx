"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { ShaderAnimation } from "@/components/ui/shader-lines"

function LoadingBar({ progress }: { progress: number }) {
  return (
    <div className="w-48 md:w-56 h-[2px] bg-foreground/10 rounded-full overflow-hidden">
      <div
        className="h-full bg-foreground/80 rounded-full transition-all duration-500 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  )
}

function BrandMark() {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-baseline gap-1">
        <span className="text-4xl md:text-5xl font-bold tracking-[-0.04em] text-foreground font-sans">
          SPACE
        </span>
        <span className="text-[10px] md:text-xs font-medium tracking-wider text-foreground/50 align-super">
          {"®"}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <span className="h-[1px] w-8 bg-foreground/20" />
        <span className="text-[11px] md:text-xs tracking-[0.35em] uppercase text-foreground/40 font-sans font-medium">
          TV
        </span>
        <span className="h-[1px] w-8 bg-foreground/20" />
      </div>
    </div>
  )
}

function StatusText({ text, visible }: { text: string; visible: boolean }) {
  return (
    <span
      className={`text-[10px] md:text-[11px] tracking-[0.25em] uppercase text-foreground/30 font-sans font-medium transition-all duration-700 ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
      }`}
    >
      {text}
    </span>
  )
}

interface SpaceTvLoadingProps {
  onComplete?: () => void
}

export function SpaceTvLoading({ onComplete }: SpaceTvLoadingProps) {
  const [phase, setPhase] = useState<"init" | "loading" | "ready" | "enter">("init")
  const [progress, setProgress] = useState(0)
  const [statusText, setStatusText] = useState("Initializing")
  const [shaderOpacity, setShaderOpacity] = useState(0)
  const [brandVisible, setBrandVisible] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    const audio = new Audio("/audio/space-tv-loading-sound.mp3")
    audioRef.current = audio
    audio.preload = "auto"
    audio.volume = 0.85
    audio.load()

    const tryPlay = () => {
      if (!audioRef.current) return
      void audioRef.current.play().catch(() => {})
    }

    tryPlay()
    window.addEventListener("pointerdown", tryPlay, { once: true })
    window.addEventListener("keydown", tryPlay, { once: true })

    return () => {
      window.removeEventListener("pointerdown", tryPlay)
      window.removeEventListener("keydown", tryPlay)
      audio.pause()
      audio.currentTime = 0
    }
  }, [])

  const simulateLoading = useCallback(() => {
    const steps = [
      { progress: 12, text: "Connecting", delay: 400 },
      { progress: 28, text: "Connecting", delay: 600 },
      { progress: 45, text: "Authenticating", delay: 500 },
      { progress: 58, text: "Authenticating", delay: 400 },
      { progress: 72, text: "Loading channels", delay: 600 },
      { progress: 88, text: "Loading channels", delay: 500 },
      { progress: 95, text: "Almost ready", delay: 400 },
      { progress: 100, text: "Ready", delay: 300 },
    ]

    let totalDelay = 0
    steps.forEach((step) => {
      totalDelay += step.delay
      setTimeout(() => {
        setProgress(step.progress)
        setStatusText(step.text)
        if (step.progress === 100) {
          setTimeout(() => setPhase("ready"), 500)
        }
      }, totalDelay)
    })
  }, [])

  useEffect(() => {
    const shaderTimer = setTimeout(() => {
      setShaderOpacity(1)
    }, 200)

    const brandTimer = setTimeout(() => {
      setBrandVisible(true)
    }, 800)

    const loadTimer = setTimeout(() => {
      setPhase("loading")
      simulateLoading()
    }, 1400)

    return () => {
      clearTimeout(shaderTimer)
      clearTimeout(brandTimer)
      clearTimeout(loadTimer)
    }
  }, [simulateLoading])

  useEffect(() => {
    if (phase === "ready") {
      const enterTimer = setTimeout(() => {
        setPhase("enter")
      }, 1200)
      return () => clearTimeout(enterTimer)
    }
  }, [phase])

  useEffect(() => {
    if (phase === "enter") {
      const completeTimer = setTimeout(() => {
        onComplete?.()
      }, 900)
      return () => clearTimeout(completeTimer)
    }
  }, [phase, onComplete])

  return (
    <div className="relative flex h-dvh w-full flex-col items-center justify-center overflow-hidden bg-background">
      <div
        className="absolute inset-0 transition-opacity duration-[2000ms] ease-out"
        style={{ opacity: shaderOpacity * 0.6 }}
      >
        <ShaderAnimation />
      </div>

      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 20%, rgba(0,0,0,0.4) 60%, rgba(0,0,0,0.85) 100%)",
        }}
      />

      <div
        className="absolute top-0 left-0 right-0 h-32 pointer-events-none"
        style={{
          background: "linear-gradient(to bottom, rgba(0,0,0,0.9) 0%, transparent 100%)",
        }}
      />

      <div
        className="absolute bottom-0 left-0 right-0 h-40 pointer-events-none"
        style={{
          background: "linear-gradient(to top, rgba(0,0,0,0.95) 0%, transparent 100%)",
        }}
      />

      <div className="relative z-10 flex flex-col items-center justify-center gap-10 px-6">
        <div
          className={`flex flex-col items-center transition-all duration-[1200ms] ease-out ${
            brandVisible ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-4 scale-95"
          }`}
        >
          <BrandMark />
        </div>

        <div
          className={`flex flex-col items-center gap-5 transition-all duration-700 ease-out ${
            phase === "enter"
              ? "opacity-0 translate-y-[-8px]"
              : phase !== "init"
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-4"
          }`}
        >
          {phase !== "init" && (
            <>
              <LoadingBar progress={progress} />
              <StatusText text={statusText} visible={phase === "loading" || phase === "ready"} />
            </>
          )}
        </div>
      </div>

      <div
        className={`absolute bottom-8 md:bottom-10 left-0 right-0 flex flex-col items-center gap-2 transition-all duration-1000 ${
          brandVisible ? "opacity-100" : "opacity-0"
        }`}
      >
        <span className="text-[9px] md:text-[10px] tracking-[0.3em] uppercase text-foreground/15 font-sans font-medium">
          Designed by Brian Shipella
        </span>
      </div>

      <div
        className={`absolute inset-0 bg-background pointer-events-none transition-opacity duration-[800ms] ${
          phase === "enter" ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  )
}
