import { registerPlugin } from "@capacitor/core"

interface PlayerOrientationPlugin {
  lockLandscape: () => Promise<void>
  unlockOrientation: () => Promise<void>
  enterImmersive: () => Promise<void>
  exitImmersive: () => Promise<void>
}

const PlayerOrientation = registerPlugin<PlayerOrientationPlugin>("PlayerOrientation")

export async function lockPlayerLandscape() {
  try {
    await PlayerOrientation.lockLandscape()
    return
  } catch {
    // ignore and try web fallback
  }

  try {
    await (screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> }).lock?.("landscape")
  } catch {
    // ignore
  }
}

export async function enterPlayerImmersive() {
  try {
    await PlayerOrientation.enterImmersive()
  } catch {
    // ignore
  }
}

export async function exitPlayerImmersive() {
  try {
    await PlayerOrientation.exitImmersive()
  } catch {
    // ignore
  }
}

export async function unlockPlayerOrientation() {
  try {
    await PlayerOrientation.unlockOrientation()
    return
  } catch {
    // ignore and try web fallback
  }

  try {
    ;(screen.orientation as ScreenOrientation & { unlock?: () => void }).unlock?.()
  } catch {
    // ignore
  }
}
