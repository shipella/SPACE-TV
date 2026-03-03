# AI IDE PROMPT: SPACE TV Premium IPTV Loading Screen

> Copy this entire prompt into OpenCode, Cursor, Windsurf, or any AI IDE to recreate the exact SPACE TV loading screen.

---

## OBJECTIVE

Build a premium, cinematic mobile IPTV loading/splash screen for "SPACE TV" using Next.js (App Router), Tailwind CSS v4, and a WebGL shader animation background. The screen should feel like the moment before a movie starts in a theater -- dark, intentional, luxurious. Think Apple TV+ or HBO Max splash screens.

## DESIGN SPECIFICATIONS

- **Background**: Near-black (#0a0a0a / oklch(0.07 0 0)) with a WebGL shader animation rendering vertical prismatic light streaks (amber/gold and cool blue tones)
- **Color palette**: Only 3 colors -- near-black background, off-white foreground (oklch 0.95), warm amber accent (oklch 0.75 0.08 65). The shader provides all chromatic color.
- **Typography**: Inter font, single family. Ultra-wide letter-spacing (0.25em-0.35em) on micro-text. -0.04em tracking on the main wordmark.
- **Layout**: Full viewport height (h-dvh), centered content, mobile-first portrait orientation.
- **Vignette**: Radial gradient overlay darkening edges, plus top/bottom linear gradient fades to black.
- **Animation sequence**: Shader fades in (200ms delay, 2s duration) -> Brand reveals (800ms delay, scale 95%->100% + fade) -> Loading bar appears (1400ms) -> Steps through status text -> Fades to black on complete.

## TECH STACK

- Next.js 16 App Router
- React 19
- Tailwind CSS v4 (with `@theme inline` config in globals.css, no tailwind.config)
- Three.js loaded via CDN (`https://cdnjs.cloudflare.com/ajax/libs/three.js/89/three.min.js`)
- No additional dependencies required beyond what ships with a standard Next.js + Tailwind project

## FILE STRUCTURE

```
app/
  layout.tsx
  page.tsx
  globals.css
components/
  space-tv-loading.tsx
  ui/
    shader-lines.tsx
```

---

## FILE 1: `components/ui/shader-lines.tsx`

This is the WebGL shader animation component. It loads Three.js from CDN and renders vertical prismatic light lines using a custom fragment shader.

```tsx
"use client"

import { useEffect, useRef } from "react"

declare global {
  interface Window {
    THREE: any
  }
}

export function ShaderAnimation() {
  const containerRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<{
    camera: any
    scene: any
    renderer: any
    uniforms: any
    animationId: number | null
  }>({
    camera: null,
    scene: null,
    renderer: null,
    uniforms: null,
    animationId: null,
  })

  useEffect(() => {
    const script = document.createElement("script")
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/three.js/89/three.min.js"
    script.onload = () => {
      if (containerRef.current && window.THREE) {
        initThreeJS()
      }
    }
    document.head.appendChild(script)

    return () => {
      if (sceneRef.current.animationId) {
        cancelAnimationFrame(sceneRef.current.animationId)
      }
      if (sceneRef.current.renderer) {
        sceneRef.current.renderer.dispose()
      }
      if (document.head.contains(script)) {
        document.head.removeChild(script)
      }
    }
  }, [])

  const initThreeJS = () => {
    if (!containerRef.current || !window.THREE) return

    const THREE = window.THREE
    const container = containerRef.current

    container.innerHTML = ""

    const camera = new THREE.Camera()
    camera.position.z = 1

    const scene = new THREE.Scene()

    const geometry = new THREE.PlaneBufferGeometry(2, 2)

    const uniforms = {
      time: { type: "f", value: 1.0 },
      resolution: { type: "v2", value: new THREE.Vector2() },
    }

    const vertexShader = `
      void main() {
        gl_Position = vec4( position, 1.0 );
      }
    `

    const fragmentShader = `
      #define TWO_PI 6.2831853072
      #define PI 3.14159265359

      precision highp float;
      uniform vec2 resolution;
      uniform float time;
        
      float random (in float x) {
          return fract(sin(x)*1e4);
      }
      float random (vec2 st) {
          return fract(sin(dot(st.xy,
                               vec2(12.9898,78.233)))*
              43758.5453123);
      }
      
      varying vec2 vUv;

      void main(void) {
        vec2 uv = (gl_FragCoord.xy * 2.0 - resolution.xy) / min(resolution.x, resolution.y);
        
        vec2 fMosaicScal = vec2(4.0, 2.0);
        vec2 vScreenSize = vec2(256,256);
        uv.x = floor(uv.x * vScreenSize.x / fMosaicScal.x) / (vScreenSize.x / fMosaicScal.x);
        uv.y = floor(uv.y * vScreenSize.y / fMosaicScal.y) / (vScreenSize.y / fMosaicScal.y);       
          
        float t = time*0.06+random(uv.x)*0.4;
        float lineWidth = 0.0008;

        vec3 color = vec3(0.0);
        for(int j = 0; j < 3; j++){
          for(int i=0; i < 5; i++){
            color[j] += lineWidth*float(i*i) / abs(fract(t - 0.01*float(j)+float(i)*0.01)*1.0 - length(uv));        
          }
        }

        gl_FragColor = vec4(color[2],color[1],color[0],1.0);
      }
    `

    const material = new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: vertexShader,
      fragmentShader: fragmentShader,
    })

    const mesh = new THREE.Mesh(geometry, material)
    scene.add(mesh)

    const renderer = new THREE.WebGLRenderer()
    renderer.setPixelRatio(window.devicePixelRatio)
    container.appendChild(renderer.domElement)

    sceneRef.current = {
      camera,
      scene,
      renderer,
      uniforms,
      animationId: null,
    }

    const onWindowResize = () => {
      const rect = container.getBoundingClientRect()
      renderer.setSize(rect.width, rect.height)
      uniforms.resolution.value.x = renderer.domElement.width
      uniforms.resolution.value.y = renderer.domElement.height
    }

    onWindowResize()
    window.addEventListener("resize", onWindowResize, false)

    const animate = () => {
      sceneRef.current.animationId = requestAnimationFrame(animate)
      uniforms.time.value += 0.05
      renderer.render(scene, camera)
    }

    animate()
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-full absolute inset-0"
    />
  )
}
```

---

## FILE 2: `components/space-tv-loading.tsx`

The main loading screen component with choreographed animation phases.

```tsx
"use client"

import { useEffect, useState, useCallback } from "react"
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

export function SpaceTvLoading() {
  const [phase, setPhase] = useState<"init" | "loading" | "ready" | "enter">("init")
  const [progress, setProgress] = useState(0)
  const [statusText, setStatusText] = useState("Initializing")
  const [shaderOpacity, setShaderOpacity] = useState(0)
  const [brandVisible, setBrandVisible] = useState(false)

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
    // Phase 1: Shader fades in
    const shaderTimer = setTimeout(() => {
      setShaderOpacity(1)
    }, 200)

    // Phase 2: Brand appears
    const brandTimer = setTimeout(() => {
      setBrandVisible(true)
    }, 800)

    // Phase 3: Start loading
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

  return (
    <div className="relative flex h-dvh w-full flex-col items-center justify-center overflow-hidden bg-background">
      {/* Shader background */}
      <div
        className="absolute inset-0 transition-opacity duration-[2000ms] ease-out"
        style={{ opacity: shaderOpacity * 0.6 }}
      >
        <ShaderAnimation />
      </div>

      {/* Dark vignette overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 20%, rgba(0,0,0,0.4) 60%, rgba(0,0,0,0.85) 100%)",
        }}
      />

      {/* Top fade to black */}
      <div
        className="absolute top-0 left-0 right-0 h-32 pointer-events-none"
        style={{
          background: "linear-gradient(to bottom, rgba(0,0,0,0.9) 0%, transparent 100%)",
        }}
      />

      {/* Bottom fade to black */}
      <div
        className="absolute bottom-0 left-0 right-0 h-40 pointer-events-none"
        style={{
          background: "linear-gradient(to top, rgba(0,0,0,0.95) 0%, transparent 100%)",
        }}
      />

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center justify-center gap-10 px-6">
        {/* Brand logo area */}
        <div
          className={`flex flex-col items-center transition-all duration-[1200ms] ease-out ${
            brandVisible ? "opacity-100 translate-y-0 scale-100" : "opacity-0 translate-y-4 scale-95"
          }`}
        >
          <BrandMark />
        </div>

        {/* Loading area */}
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

      {/* Bottom credit */}
      <div
        className={`absolute bottom-8 md:bottom-10 left-0 right-0 flex flex-col items-center gap-2 transition-all duration-1000 ${
          brandVisible ? "opacity-100" : "opacity-0"
        }`}
      >
        <span className="text-[9px] md:text-[10px] tracking-[0.3em] uppercase text-foreground/15 font-sans font-medium">
          Designed by Brian Shipella
        </span>
      </div>

      {/* Ready state overlay -- fades to black when loading completes */}
      <div
        className={`absolute inset-0 bg-background pointer-events-none transition-opacity duration-[800ms] ${
          phase === "enter" ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  )
}
```

---

## FILE 3: `app/page.tsx`

```tsx
import { SpaceTvLoading } from "@/components/space-tv-loading"

export default function Page() {
  return <SpaceTvLoading />
}
```

---

## FILE 4: `app/layout.tsx`

```tsx
import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const _inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
})

export const metadata: Metadata = {
  title: 'SPACE\u00AE TV',
  description: 'Premium IPTV Streaming Experience',
}

export const viewport: Viewport = {
  themeColor: '#0a0a0a',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-background text-foreground">
        {children}
      </body>
    </html>
  )
}
```

---

## FILE 5: `app/globals.css`

This uses Tailwind CSS v4 syntax with `@theme inline`. No `tailwind.config.js` needed.

```css
@import 'tailwindcss';

:root {
  --background: oklch(0.07 0 0);
  --foreground: oklch(0.95 0 0);
  --card: oklch(0.1 0 0);
  --card-foreground: oklch(0.95 0 0);
  --popover: oklch(0.1 0 0);
  --popover-foreground: oklch(0.95 0 0);
  --primary: oklch(0.95 0 0);
  --primary-foreground: oklch(0.07 0 0);
  --secondary: oklch(0.15 0 0);
  --secondary-foreground: oklch(0.9 0 0);
  --muted: oklch(0.15 0 0);
  --muted-foreground: oklch(0.55 0 0);
  --accent: oklch(0.75 0.08 65);
  --accent-foreground: oklch(0.07 0 0);
  --destructive: oklch(0.577 0.245 27.325);
  --destructive-foreground: oklch(0.577 0.245 27.325);
  --border: oklch(0.2 0 0);
  --input: oklch(0.2 0 0);
  --ring: oklch(0.4 0 0);
  --radius: 0.5rem;
}

@theme inline {
  --font-sans: 'Inter', 'Inter Fallback', system-ui, sans-serif;
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground;
  }
}
```

---

## CRITICAL IMPLEMENTATION NOTES

1. **Three.js is loaded via CDN** (v89) -- do NOT install it as an npm package. The script tag is injected at runtime in the ShaderAnimation component.
2. **The shader creates vertical prismatic light lines** with warm amber/gold and cool blue tones on pure black. The fragment shader uses nested loops over 3 color channels and 5 iterations to create the light-streak effect.
3. **Animation choreography is key** -- the loading is NOT instant. There are deliberate pauses between phases (shader fade -> brand reveal -> loading bar -> status text cycling -> final fade to black). The timing makes it feel cinematic.
4. **The shader opacity is capped at 0.6** (`shaderOpacity * 0.6`) so it stays subdued behind the brand. It's atmosphere, not the hero.
5. **Vignette layering**: Three overlay divs create the vignette -- a radial gradient for corner darkening, plus top and bottom linear gradients. This frames the shader light in the center.
6. **The bottom credit reads "DESIGNED BY BRIAN SHIPELLA"** in 9px uppercase with 0.3em letter-spacing at 15% foreground opacity.
7. **Mobile-first**: Uses `h-dvh` for proper mobile viewport, `userScalable: false` in viewport config, responsive text sizes (`text-4xl md:text-5xl`).
8. **No dependencies beyond Next.js + Tailwind**: The only external resource is the Three.js CDN script.

## DEPENDENCIES

```json
{
  "next": "^14.0.0",
  "react": "^18.0.0",
  "react-dom": "^18.0.0",
  "tailwindcss": "^4.0.0"
}
```

Create all 5 files exactly as shown. The result should be a full-screen cinematic loading screen with animated shader lines behind the SPACE TV wordmark, a thin progress bar, and cycling status text, all fading to black when complete.
