import { isApprovedHost } from "@/lib/stream/allowedHosts"
import { getProviderName, type ProviderRequestInput } from "@/lib/stream/providers"
import { STREAM_PROVIDERS, type StreamProviderKey } from "@/config/streamProviders"

export type StreamSource = {
  provider: StreamProviderKey
  url: string
  host: string
  approved: boolean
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
const SOURCE_CACHE_VERSION = "v5"
const sourceCache = new Map<string, { source: StreamSource; expiresAt: number }>()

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

    if (!parsed.source?.url || !isApprovedHost(parsed.source.url, "vidlink")) {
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
}

function buildVidlinkSource(input: ProviderRequestInput): StreamSource {
  const url = input.mediaType === "movie"
    ? STREAM_PROVIDERS.vidlink.movie(input.tmdbId)
    : input.mediaType === "tv"
      ? STREAM_PROVIDERS.vidlink.tv(input.tmdbId, input.season || 1, input.episode || 1)
      : STREAM_PROVIDERS.vidlink.anime(input.tmdbId, input.animeNumber || 1, input.animeVariant || "sub", input.animeFallback)

  const approved = isApprovedHost(url, "vidlink")
  const host = getHost(url)

  if (!approved) {
    console.warn("[stream] rejected host", { host, provider: "vidlink", url })
    throw new Error("No approved source available.")
  }

  return {
    provider: "vidlink",
    url,
    host,
    approved,
    mediaType: input.mediaType,
    tmdbId: input.tmdbId,
    season: input.season,
    episode: input.episode,
    animeNumber: input.animeNumber,
    animeVariant: input.animeVariant,
    animeFallback: input.animeFallback,
    proxyUrl: url,
    mode: "embed",
  }
}

export async function resolvePreferredSource(input: ProviderRequestInput, _workerUrlOverride?: string | null): Promise<StreamSource> {
  const cached = readCachedSource(input)
  if (cached) {
    console.info("[stream] provider success", { provider: cached.provider, host: cached.host, cache: true })
    return cached
  }

  try {
    console.info("[stream] provider attempt", { provider: "vidlink", tmdbId: input.tmdbId, season: input.season, episode: input.episode })
    const source = buildVidlinkSource(input)
    console.info("[stream] provider success", { provider: source.provider, host: source.host })
    writeCachedSource(input, source)
    return source
  } catch (error) {
    console.error("[stream] no valid source", error)
    throw error instanceof Error ? error : new Error("No approved source available.")
  }
}

export function getSourceCacheKey(input: ProviderRequestInput) {
  return getCacheKey(input)
}

export function getSourceLabel(source: StreamSource) {
  return getProviderName(source.provider)
}
