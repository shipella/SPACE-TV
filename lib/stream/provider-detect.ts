import type { StreamProviderKey } from "@/config/streamProviders"

export function detectStreamProvider(_url: string, _fallback: StreamProviderKey = "vidlink"): StreamProviderKey {
  return "vidlink"
}
