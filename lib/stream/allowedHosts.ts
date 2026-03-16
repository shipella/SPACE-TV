import {
  ALLOWED_STREAM_HOSTS,
  APPROVED_REDIRECT_HOSTS,
  STREAM_PROVIDERS,
  type StreamProviderKey,
} from "@/config/streamProviders"

function normalizeHost(hostname: string) {
  return hostname.trim().toLowerCase()
}

function matchesHost(hostname: string, allowedHost: string) {
  const normalizedHost = normalizeHost(hostname)
  const normalizedAllowed = normalizeHost(allowedHost)
  return normalizedHost === normalizedAllowed || normalizedHost.endsWith(`.${normalizedAllowed}`)
}

export function getUrlHostname(value: string) {
  try {
    return normalizeHost(new URL(value).hostname)
  } catch {
    return ""
  }
}

export function isConfiguredProviderHost(url: string, provider: StreamProviderKey) {
  const hostname = getUrlHostname(url)
  if (!hostname) return false

  const config = STREAM_PROVIDERS[provider]
  return config.approvedHosts.some((host) => matchesHost(hostname, host))
}

export function isApprovedRedirectHost(url: string, provider?: StreamProviderKey) {
  const hostname = getUrlHostname(url)
  if (!hostname) return false

  const approvedHosts = provider
    ? STREAM_PROVIDERS[provider].approvedRedirectHosts
    : APPROVED_REDIRECT_HOSTS

  return approvedHosts.some((host) => matchesHost(hostname, host))
}

export function isApprovedHost(url: string, provider?: StreamProviderKey) {
  const hostname = getUrlHostname(url)
  if (!hostname) return false

  if (provider) {
    return isConfiguredProviderHost(url, provider) || isApprovedRedirectHost(url, provider)
  }

  return [...ALLOWED_STREAM_HOSTS, ...APPROVED_REDIRECT_HOSTS].some((host) => matchesHost(hostname, host))
}
