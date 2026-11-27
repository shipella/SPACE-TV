import { getProviderName } from "@/lib/stream/providers"
import {
  normalizeProviderPreference,
  type StreamProviderId,
} from "@/services/streamProviders"

export interface ResolvedStreamCandidate {
  id: string
  provider: StreamProviderId
  providerName: string
  sourceId: string
  sourceName: string
  targetUrl: string
  playerUrl: string
  direct: boolean
}

export interface ResolveStreamResponse {
  ok: boolean
  candidates: ResolvedStreamCandidate[]
  selectedProvider: StreamProviderId
  message?: string
}

const DEFAULT_STREAM_WORKER_URL = (
  process.env.NEXT_PUBLIC_STREAM_WORKER_URL || "https://space-tv-stream-gateway.bshipella.workers.dev"
).trim()

export function normalizeWorkerUrl(value?: string | null) {
  const normalized = (value || "").trim().replace(/\/+$/, "")
  return normalized
}

export function getConfiguredWorkerUrl(override?: string | null) {
  return normalizeWorkerUrl(override) || DEFAULT_STREAM_WORKER_URL
}

function buildWorkerUrl(baseUrl: string, pathname: string, searchParams: Record<string, string | number | undefined>) {
  const url = new URL(pathname, `${normalizeWorkerUrl(baseUrl)}/`)

  Object.entries(searchParams).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return
    url.searchParams.set(key, String(value))
  })

  return url.toString()
}

export function buildResolveUrl(
  workerUrl: string,
  params: {
    tmdbId: number
    mediaType: "movie" | "tv"
    season?: number
    episode?: number
    preferredProvider?: StreamProviderId
  },
) {
  return buildWorkerUrl(workerUrl, "/resolve", {
    tmdbId: params.tmdbId,
    mediaType: params.mediaType,
    season: params.season,
    episode: params.episode,
    provider: normalizeProviderPreference(params.preferredProvider),
  })
}

export async function resolveStreamCandidates(
  params: {
    tmdbId: number
    mediaType: "movie" | "tv"
    season?: number
    episode?: number
    preferredProvider?: StreamProviderId
  },
  workerUrlOverride?: string | null,
): Promise<ResolveStreamResponse> {
  const workerUrl = getConfiguredWorkerUrl(workerUrlOverride)

  if (!workerUrl) {
    throw new Error("Stream gateway URL is missing. Add your Cloudflare Worker URL in Settings.")
  }

  const response = await fetch(buildResolveUrl(workerUrl, params))

  if (!response.ok) {
    throw new Error(`Stream gateway error: ${response.status}`)
  }

  const data = (await response.json()) as ResolveStreamResponse & {
    candidates?: Array<Partial<ResolvedStreamCandidate>>
  }

  return {
    ok: Boolean(data.ok),
    selectedProvider: normalizeProviderPreference(data.selectedProvider),
    message: data.message,
    candidates: (data.candidates || [])
      .filter((candidate): candidate is ResolvedStreamCandidate => Boolean(candidate.id && candidate.playerUrl && candidate.targetUrl && candidate.sourceId && candidate.sourceName))
      .map((candidate) => ({
        id: candidate.id,
        provider: normalizeProviderPreference(candidate.provider),
        providerName: candidate.providerName || getProviderName(normalizeProviderPreference(candidate.provider)),
        sourceId: candidate.sourceId,
        sourceName: candidate.sourceName,
        targetUrl: candidate.targetUrl,
        playerUrl: candidate.playerUrl,
        direct: Boolean(candidate.direct),
      })),
  }
}
