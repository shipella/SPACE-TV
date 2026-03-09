"use client"

import { useCallback, useEffect, useRef } from "react"

interface UseAdBlockerOptions {
  containerRef: React.RefObject<HTMLElement | null>
  enabled?: boolean
}

const AD_SELECTORS = [
  "iframe[src*='ads']",
  "iframe[src*='pop']",
  "iframe[src*='doubleclick']",
  "iframe[src*='googlesyndication']",
  "div[class*='banner']",
  "div[id*='ads']",
  "div[class*='overlay']",
  "div[class*='popup']",
  ".ad-container",
  ".ad-wrapper",
]

export function useAdBlocker({ containerRef, enabled = true }: UseAdBlockerOptions) {
  const blockedCountRef = useRef(0)

  const removeAdElements = useCallback(() => {
    if (!enabled || !containerRef.current) return

    for (const selector of AD_SELECTORS) {
      const nodes = containerRef.current.querySelectorAll(selector)
      nodes.forEach((node) => {
        node.remove()
        blockedCountRef.current += 1
      })
    }
  }, [containerRef, enabled])

  useEffect(() => {
    if (!enabled || !containerRef.current) return

    removeAdElements()

    const observer = new MutationObserver(() => {
      removeAdElements()
    })

    observer.observe(containerRef.current, {
      childList: true,
      subtree: true,
    })

    const interval = window.setInterval(removeAdElements, 1500)

    return () => {
      observer.disconnect()
      window.clearInterval(interval)
    }
  }, [containerRef, enabled, removeAdElements])

  return {
    blockedCount: blockedCountRef.current,
    refresh: removeAdElements,
  }
}

export function getEmbedIframeAttributes() {
  return {
    allow: "autoplay; encrypted-media; picture-in-picture",
    allowFullScreen: true,
    referrerPolicy: "origin" as const,
    sandbox: "allow-forms allow-same-origin allow-scripts allow-presentation",
  }
}
