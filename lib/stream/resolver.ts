import { getProviderName, type ProviderRequestInput } from "@/lib/stream/providers"
import {
  streamProviderManager,
  type ProviderRequest,
  type StreamResolutionResult,
  type StreamSource as ProviderStreamSource,
} from "@/lib/stream/providers/index"
import type { StreamProviderKey } from "@/config/streamProviders"
import { startTorrentStream } from "@/lib/stream/torrent-stream"
import { Capacitor } from "@capacitor/core"

export type StreamSource = {
  provider: StreamProviderKey
  url: string
  host: string
  approved: boolean
  label?: string
  mediaType: "movie" | "tv" | "anime"
  tmdbId: number
  season?: number
  episode?: number
  animeNumber?: number
  animeVariant?: "sub" | "dub"
  animeFallback?: boolean
  proxyUrl: string
  mode: "direct" | "embed"
}

export type ResolveStreamState =
  | { status: "idle" | "resolving" | "loading-provider" }
  | { status: "fallback"; from: StreamProviderKey; to: StreamProviderKey }
  | { status: "ready"; source: StreamSource }
  | { status: "error"; message: string }

const SOURCE_CACHE_TTL = 10 * 60 * 1000
const FAILURE_CACHE_TTL = 30 * 1000
const SOURCE_CACHE_VERSION = "v7"
const FAILURE_CACHE_VERSION = "fail-v1"
const sourceCache = new Map<string, { source: StreamSource; expiresAt: number }>()
const failureCache = new Map<string, { message: string; expiresAt: number }>()

function getCacheKey(input: ProviderRequestInput) {
  return input.mediaType === "movie"
    ? `source:movie:${input.tmdbId}`
    : input.mediaType === "tv"
      ? `source:tv:${input.tmdbId}:${input.season || 1}:${input.episode || 1}`
      : `source:anime:${input.tmdbId}:${input.animeNumber || 1}:${input.animeVariant || "sub"}`
}

function getLocalCacheKey(input: ProviderRequestInput) {
  return `spacetv:${SOURCE_CACHE_VERSION}:${getCacheKey(input)}`
}

function getLocalFailureKey(input: ProviderRequestInput) {
  return `spacetv:${FAILURE_CACHE_VERSION}:${getCacheKey(input)}`
}

function getHost(url: string) {
  try {
    return new URL(url).hostname.toLowerCase()
  } catch {
    return ""
  }
}

function readCachedSource(input: ProviderRequestInput) {
  const cacheKey = getCacheKey(input)
  const now = Date.now()
  const memoryEntry = sourceCache.get(cacheKey)

  if (memoryEntry && memoryEntry.expiresAt > now) {
    return memoryEntry.source
  }

  if (typeof window === "undefined") {
    return null
  }

  try {
    const raw = window.localStorage.getItem(getLocalCacheKey(input))
    if (!raw) return null

    const parsed = JSON.parse(raw) as { source: StreamSource; expiresAt: number }
    if (parsed.expiresAt <= now) {
      window.localStorage.removeItem(getLocalCacheKey(input))
      return null
    }

    if (!parsed.source?.url) {
      window.localStorage.removeItem(getLocalCacheKey(input))
      return null
    }

    sourceCache.set(cacheKey, parsed)
    return parsed.source
  } catch {
    return null
  }
}

function writeCachedSource(input: ProviderRequestInput, source: StreamSource) {
  const cacheKey = getCacheKey(input)
  const payload = {
    source,
    expiresAt: Date.now() + SOURCE_CACHE_TTL,
  }

  sourceCache.set(cacheKey, payload)

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(getLocalCacheKey(input), JSON.stringify(payload))
    } catch {
      // ignore local cache failures
    }
  }

  clearCachedFailure(input)
}

function readCachedFailure(input: ProviderRequestInput): string | null {
  const cacheKey = getCacheKey(input)
  const now = Date.now()
  const memoryEntry = failureCache.get(cacheKey)

  if (memoryEntry && memoryEntry.expiresAt > now) {
    return memoryEntry.message
  }

  if (typeof window === "undefined") {
    return null
  }

  try {
    const raw = window.localStorage.getItem(getLocalFailureKey(input))
    if (!raw) return null

    const parsed = JSON.parse(raw) as { message: string; expiresAt: number }
    if (parsed.expiresAt <= now) {
      window.localStorage.removeItem(getLocalFailureKey(input))
      return null
    }

    failureCache.set(cacheKey, parsed)
    return parsed.message
  } catch {
    return null
  }
}

function writeCachedFailure(input: ProviderRequestInput, message: string) {
  const cacheKey = getCacheKey(input)
  const payload = {
    message,
    expiresAt: Date.now() + FAILURE_CACHE_TTL,
  }

  failureCache.set(cacheKey, payload)

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(getLocalFailureKey(input), JSON.stringify(payload))
    } catch {
      // ignore local cache failures
    }
  }
}

function clearCachedFailure(input: ProviderRequestInput) {
  failureCache.delete(getCacheKey(input))

  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(getLocalFailureKey(input))
    } catch {
      // ignore local cache failures
    }
  }
}

function providerLabel(providerId: string): string {
  try {
    return getProviderName(providerId as StreamProviderKey)
  } catch {
    return providerId
  }
}

function toProviderKey(provider: string): StreamProviderKey {
  if (provider === "torrent" || provider === "vidapi" || provider === "cinesrc") {
    return provider
  }
  console.warn(`[Resolver] Unknown provider "${provider}", treating as torrent`)
  return "torrent"
}

function adaptSource(source: ProviderStreamSource, input: ProviderRequestInput): StreamSource {
  const mode: "direct" | "embed" =
    source.isDirect ? "direct" : source.format === "embed" ? "embed" : "direct"

  return {
    provider: toProviderKey(source.provider),
    url: source.url,
    host: getHost(source.url),
    approved: true,
    label: source.label,
    mediaType: source.mediaType ?? input.mediaType,
    tmdbId: source.tmdbId ?? input.tmdbId,
    season: source.season ?? input.season,
    episode: source.episode ?? input.episode,
    animeNumber: source.animeNumber ?? input.animeNumber,
    animeVariant: source.animeVariant ?? input.animeVariant,
    animeFallback: input.animeFallback,
    proxyUrl: source.proxyUrl || source.url,
    mode,
  }
}

function buildFailureMessage(errors: StreamResolutionResult["errors"]): string {
  if (errors.length === 0) {
    return "No streaming sources available. Please try again later."
  }

  const parts = errors.map((error) => {
    const name = providerLabel(error.provider)

    switch (error.code) {
      case "UNSUPPORTED":
        return `${name} unavailable on this device`
      case "TIMEOUT":
        return `${name} embed unreachable`
      case "NO_STREAM":
        return error.message.toLowerCase().includes("unreachable")
          ? `${name} embed unreachable`
          : `${name} returned no streams`
      default:
        return `${name} failed (${error.code.toLowerCase()})`
    }
  })

  return `No streaming sources available. ${parts.join(". ")}.`
}

export async function resolvePreferredSource(input: ProviderRequestInput, attemptOffset?: number): Promise<StreamSource> {
  // 1. Check the happy cache first
  const cached = readCachedSource(input)
  if (cached) {
    console.info("[stream] provider success (cache)", { provider: cached.provider, mode: cached.mode })
    return cached
  }

  // 2. Check the failure cache - avoids repeating slow 10s embed probes
  const cachedFailure = readCachedFailure(input)
  if (cachedFailure) {
    console.info("[stream] provider failure (cache)", { message: cachedFailure })
    throw new Error(cachedFailure)
  }

  // 3. Build the provider request and let the manager walk the chain:
  //    torrent (native) -> vidapi -> cinesrc, validating/falling back internally
  const request: ProviderRequest = {
    mediaType: input.mediaType,
    tmdbId: input.tmdbId,
    season: input.season,
    episode: input.episode,
    animeNumber: input.animeNumber,
    animeVariant: input.animeVariant,
    animeFallback: input.animeFallback,
  }

  let result: StreamResolutionResult
  try {
    result =
      request.mediaType === "movie"
        ? await streamProviderManager.getMovieStreams(request)
        : await streamProviderManager.getEpisodeStreams(request)
  } catch (error) {
    const message = error instanceof Error ? error.message : "Stream resolution failed"
    writeCachedFailure(input, message)
    console.warn("[Resolver] provider chain threw:", error)
    throw new Error(message)
  }

  if (result.sources.length > 0) {
    const source = adaptSource(result.sources[0], input)
    writeCachedSource(input, source)
    console.log(`[Resolver] Using ${source.provider} as primary source (${source.mode})`)
    return source
  }

  const message = buildFailureMessage(result.errors)
  writeCachedFailure(input, message)
  console.warn("[Resolver] no providers available", result.errors)
  throw new Error(message)
}

export function getSourceCacheKey(input: ProviderRequestInput) {
  return getCacheKey(input)
}

export function getSourceLabel(source: StreamSource) {
  return getProviderName(source.provider)
}

export async function resolveMagnetSource(magnetUri: string, title: string): Promise<StreamSource> {
  if (!Capacitor.isNativePlatform()) {
    throw new Error("Magnet streaming is only available on native platforms")
  }

  const result = await startTorrentStream(magnetUri)

  const source: StreamSource = {
    provider: "torrent",
    url: result.streamUrl,
    host: "127.0.0.1",
    approved: true,
    mediaType: "movie",
    tmdbId: 0,
    proxyUrl: result.streamUrl,
    mode: "direct",
  }

  return source
}