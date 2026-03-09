const DOH_ENDPOINT = "https://my.ublockdns.com/wf9p23vb"

export const blockedDomains = [
  "doubleclick.net",
  "googlesyndication.com",
  "popads.net",
  "propellerads.com",
  "adsterra.com",
  "ads.youtube.com",
  "analytics.google.com",
]

export interface DnsResolveResult {
  ok: boolean
  blocked: boolean
  domain: string
  answer?: unknown
}

export function extractDomain(input: string) {
  try {
    return new URL(input).hostname
  } catch {
    return input
  }
}

export function isBlockedDomain(domain: string) {
  return blockedDomains.some((blocked) => domain === blocked || domain.endsWith(`.${blocked}`))
}

export async function resolveDomain(domain: string) {
  const url = `${DOH_ENDPOINT}?name=${encodeURIComponent(domain)}&type=A`
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`DNS resolve failed for ${domain}`)
  }
  return res.json()
}

export async function canLoadUrl(url: string): Promise<DnsResolveResult> {
  const domain = extractDomain(url)

  if (isBlockedDomain(domain)) {
    console.log("Blocked domain:", domain)
    return { ok: false, blocked: true, domain }
  }

  try {
    const data = await resolveDomain(domain)
    const hasAnswer = Array.isArray((data as { Answer?: unknown[] }).Answer) && (data as { Answer?: unknown[] }).Answer!.length > 0

    if (!hasAnswer) {
      console.log("Blocked domain:", domain)
      return { ok: false, blocked: true, domain, answer: data }
    }

    return { ok: true, blocked: false, domain, answer: data }
  } catch {
    console.log("Blocked domain:", domain)
    return { ok: false, blocked: true, domain }
  }
}
