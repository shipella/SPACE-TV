type MediaType = "movie" | "tv"

interface ResolveParams {
  tmdbId: number
  mediaType: MediaType
  season?: number
  episode?: number
}

interface ResolvedCandidate {
  id: string
  provider: "vidlink"
  providerName: string
  sourceId: string
  sourceName: string
  targetUrl: string
  playerUrl: string
  direct: boolean
}

interface CacheEntry<T> {
  expiresAt: number
  value: T
}

const WORKER_VERSION = "6.0.0"
const USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36"
const RESOLVE_TTL = 10 * 60 * 1000
const resolveCache = new Map<string, CacheEntry<{ ok: boolean; selectedProvider: "vidlink"; message: string; candidates: ResolvedCandidate[] }>>()

const PRIMARY_HOST = "vidlink.pro"
const HOST_PATTERNS = [
  "vidlink.pro",
  "workers.dev",
  "live",
  "site",
  "shop",
  "2cdns.com",
  "premilkyway.com",
  "huntrexus.com",
  "cdn.jwplayer.com",
  "content.jwplatform.com",
  "jwplayer.com",
  "jwplatform.com",
  "image.tmdb.org",
  "wsrv.nl",
  "cdnjs.cloudflare.com",
  "fonts.googleapis.com",
  "fonts.gstatic.com",
  "gstatic.com",
]

const BLOCKED_HOSTS = [
  "play.xpass.top",
  "brightadnetwork.com",
  "dcbbwymp1bhlf.cloudfront.net",
  "popads.net",
  "popcash.net",
  "googletagmanager.com",
  "google-analytics.com",
  "doubleclick.net",
  "mc.yandex.ru",
  "clarity.ms",
  "static.cloudflareinsights.com",
  "googlesyndication.com",
  "ads",
]

const BLOCKED_PATH_PATTERNS = [
  "/api/mercury",
  "/api/venus",
  "/api/skip-events",
]

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders() })
    }

    const url = new URL(request.url)

    if (url.pathname === "/health") {
      return jsonResponse({ ok: true, version: WORKER_VERSION, provider: PRIMARY_HOST })
    }

    if (url.pathname === "/resolve") {
      const params = getResolveParams(url)
      if (params instanceof Response) return params
      return jsonResponse(resolveSource(url.origin, params))
    }

    if (url.pathname === "/proxy") {
      return handleProxyRequest(request, url)
    }

    return jsonResponse({ ok: false, message: "Not found" }, 404)
  },
}

function corsHeaders() {
  return {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET,HEAD,POST,OPTIONS",
    "access-control-allow-headers": "content-type,range",
    "access-control-expose-headers": "accept-ranges,content-length,content-range,content-type",
  }
}

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "content-type": "application/json; charset=UTF-8",
      "cache-control": "no-store",
      ...corsHeaders(),
    },
  })
}

function htmlResponse(html: string, status = 200) {
  return new Response(html, {
    status,
    headers: {
      "content-type": "text/html; charset=UTF-8",
      "cache-control": "no-store",
      ...corsHeaders(),
    },
  })
}

function getResolveParams(url: URL): ResolveParams | Response {
  const tmdbId = Number(url.searchParams.get("tmdbId"))
  const mediaType = url.searchParams.get("mediaType")
  const season = Number(url.searchParams.get("season") || 1)
  const episode = Number(url.searchParams.get("episode") || 1)

  if (!Number.isFinite(tmdbId) || tmdbId <= 0) {
    return jsonResponse({ ok: false, message: "Invalid tmdbId" }, 400)
  }

  if (mediaType !== "movie" && mediaType !== "tv") {
    return jsonResponse({ ok: false, message: "Invalid mediaType" }, 400)
  }

  return {
    tmdbId,
    mediaType,
    season: Number.isFinite(season) && season > 0 ? season : 1,
    episode: Number.isFinite(episode) && episode > 0 ? episode : 1,
  }
}

function getResolveCacheKey(params: ResolveParams) {
  return params.mediaType === "movie"
    ? `resolve:movie:${params.tmdbId}`
    : `resolve:tv:${params.tmdbId}:${params.season || 1}:${params.episode || 1}`
}

function getVidlinkUrl(params: ResolveParams) {
  return params.mediaType === "movie"
    ? `https://vidlink.pro/movie/${params.tmdbId}?player=jw&ref=mapple&autoplay=true&poster=false&title=false`
    : `https://vidlink.pro/tv/${params.tmdbId}/${params.season || 1}/${params.episode || 1}?player=jw&ref=mapple&autoplay=true&poster=false&title=false`
}

function resolveSource(origin: string, params: ResolveParams) {
  const cacheKey = getResolveCacheKey(params)
  const cached = resolveCache.get(cacheKey)
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value
  }

  const targetUrl = getVidlinkUrl(params)
  console.info("[stream] provider attempt", { provider: "vidlink", tmdbId: params.tmdbId, season: params.season, episode: params.episode })

  const payload = {
    ok: true,
    selectedProvider: "vidlink" as const,
    message: "Loading video...",
    candidates: [
      {
        id: `vidlink-${params.mediaType}-${params.tmdbId}-${params.season || 1}-${params.episode || 1}`,
        provider: "vidlink" as const,
        providerName: "VidLink",
        sourceId: "vidlink",
        sourceName: "VidLink",
        targetUrl,
        playerUrl: buildProxyUrl(origin, targetUrl, targetUrl),
        direct: false,
      },
    ],
  }

  resolveCache.set(cacheKey, {
    expiresAt: Date.now() + RESOLVE_TTL,
    value: payload,
  })

  console.info("[stream] provider success", { provider: "vidlink", host: PRIMARY_HOST })
  return payload
}

function getHostname(value: string) {
  try {
    return new URL(value).hostname.toLowerCase()
  } catch {
    return ""
  }
}

function matchesHost(hostname: string, pattern: string) {
  return hostname === pattern || hostname.endsWith(`.${pattern}`)
}

function isBlockedHost(url: string) {
  const hostname = getHostname(url)
  if (!hostname) return true
  return BLOCKED_HOSTS.some((pattern) => matchesHost(hostname, pattern))
}

function isApprovedHost(url: string) {
  const hostname = getHostname(url)
  if (!hostname) return false
  if (isBlockedHost(url)) return false
  return HOST_PATTERNS.some((pattern) => matchesHost(hostname, pattern))
}

function isBlockedPath(url: string) {
  try {
    const pathname = new URL(url).pathname.toLowerCase()
    return BLOCKED_PATH_PATTERNS.some((pattern) => pathname.includes(pattern))
  } catch {
    return false
  }
}

function toAbsoluteUrl(rawValue: string, baseUrl: string) {
  try {
    return new URL(rawValue, baseUrl).toString()
  } catch {
    return null
  }
}

function buildProxyUrl(origin: string, targetUrl: string, referer?: string) {
  const url = new URL("/proxy", `${origin}/`)
  url.searchParams.set("url", targetUrl)
  if (referer) {
    url.searchParams.set("referer", referer)
  }
  try {
    const target = new URL(targetUrl)
    target.searchParams.forEach((value, key) => {
      url.searchParams.set(key, value)
    })
  } catch {
    // ignore invalid target url
  }
  return url.toString()
}

async function handleProxyRequest(request: Request, url: URL) {
  const rawTarget = url.searchParams.get("url")
  const referer = url.searchParams.get("referer") || undefined

  if (!rawTarget) {
    return jsonResponse({ ok: false, message: "Missing url" }, 400)
  }

  const targetUrl = toAbsoluteUrl(rawTarget, referer || request.url)
  if (!targetUrl || !targetUrl.startsWith("https://") || !isApprovedHost(targetUrl) || isBlockedPath(targetUrl)) {
    console.warn("[stream] rejected host", { host: getHostname(targetUrl || rawTarget) })
    return jsonResponse({ ok: false, message: "No approved source available." }, 400)
  }

  const upstream = await fetchUpstream(targetUrl, request, referer)
  const contentType = upstream.headers.get("content-type") || ""
  const origin = new URL(request.url).origin

  if (!upstream.ok) {
    return new Response(upstream.body, {
      status: upstream.status,
      headers: createProxyResponseHeaders(upstream.headers, { "cache-control": "no-store" }),
    })
  }

  if (isHtmlLike(targetUrl, contentType)) {
    const html = await upstream.text()
    return htmlResponse(rewriteHtmlDocument(html, targetUrl, origin), upstream.status)
  }

  const textCandidate = isTextLike(contentType) || /\.(m3u8|txt)(\?|#|$)/i.test(targetUrl)
  if (textCandidate) {
    const text = await upstream.text()
    if (looksLikePlaylist(text)) {
      return new Response(rewriteManifest(text, targetUrl, origin), {
        status: upstream.status,
        headers: createProxyResponseHeaders(upstream.headers, {
          "content-type": "application/vnd.apple.mpegurl; charset=UTF-8",
          "cache-control": "public, max-age=20",
        }),
      })
    }

    return new Response(text, {
      status: upstream.status,
      headers: createProxyResponseHeaders(upstream.headers, {
        "cache-control": "public, max-age=120",
      }),
    })
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: createProxyResponseHeaders(upstream.headers, {
      "cache-control": /\.(ts|m4s|m3u8|mp4|webm)(\?|#|$)/i.test(targetUrl) ? "public, max-age=3600" : "public, max-age=300",
    }),
  })
}

function isHtmlLike(targetUrl: string, contentType: string) {
  return /text\/html|application\/xhtml\+xml/i.test(contentType) || /\/movie\/|\/tv\//i.test(targetUrl)
}

function isTextLike(contentType: string) {
  return /text\/plain|application\/json|application\/javascript|text\/javascript|application\/x-javascript|text\/css|mpegurl/i.test(contentType)
}

function looksLikePlaylist(body: string) {
  return body.trim().startsWith("#EXTM3U")
}

async function fetchUpstream(targetUrl: string, request: Request, referer?: string) {
  const headers = new Headers({
    "user-agent": USER_AGENT,
    accept: request.headers.get("accept") || "*/*",
    "accept-language": request.headers.get("accept-language") || "en-US,en;q=0.9",
  })

  const range = request.headers.get("range")
  if (range) headers.set("range", range)

  if (referer) {
    headers.set("referer", referer)
    try {
      headers.set("origin", new URL(referer).origin)
    } catch {
      // ignore invalid referer origin
    }
  }

  return fetch(targetUrl, {
    method: request.method === "OPTIONS" ? "GET" : request.method,
    headers,
    body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
    redirect: "follow",
    cf: request.method === "GET" && !range ? { cacheEverything: true, cacheTtl: /\.(ts|m4s|mp4|webm)(\?|#|$)/i.test(targetUrl) ? 3600 : 60 } : undefined,
  } as RequestInit & { cf?: { cacheEverything?: boolean; cacheTtl?: number } })
}

function rewriteManifest(body: string, manifestUrl: string, origin: string) {
  return body
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim()
      if (!trimmed) return line

      if (trimmed.startsWith("#")) {
        return line.replace(/URI="([^"]+)"/gi, (_match, value) => {
          const absolute = toAbsoluteUrl(value, manifestUrl)
          return absolute && isApprovedHost(absolute)
            ? `URI="${buildProxyUrl(origin, absolute, manifestUrl)}"`
            : `URI="${value}"`
        })
      }

      const absolute = toAbsoluteUrl(trimmed, manifestUrl)
      return absolute && isApprovedHost(absolute) ? buildProxyUrl(origin, absolute, manifestUrl) : line
    })
    .join("\n")
}

function rewriteHtmlDocument(html: string, upstreamUrl: string, origin: string) {
  let rewritten = html
    .replace(/<meta[^>]+http-equiv=["']Content-Security-Policy["'][^>]*>/gi, "")
    .replace(/<meta[^>]+http-equiv=["']X-Frame-Options["'][^>]*>/gi, "")
    .replace(/integrity=["'][^"']+["']/gi, "")
    .replace(/<script[^>]+(?:googletagmanager|google-analytics|mc\.yandex|clarity|cloudflareinsights|googlesyndication|brightadnetwork|dcbbwymp1bhlf)[^>]*><\/script>/gi, "")

  rewritten = rewritten.replace(/((?:src|href|poster|action|data-src|data-href)\s*=\s*["'])([^"']+)(["'])/gi, (match, prefix, value, suffix) => {
    const absolute = toAbsoluteUrl(value, upstreamUrl)
    if (!absolute || !isApprovedHost(absolute)) {
      return `${prefix}about:blank${suffix}`
    }

    return `${prefix}${buildProxyUrl(origin, absolute, upstreamUrl)}${suffix}`
  })

  const injection = createBridgeScript(upstreamUrl, origin)
  return /<head[^>]*>/i.test(rewritten)
    ? rewritten.replace(/<head([^>]*)>/i, `<head$1>${injection}`)
    : `${injection}${rewritten}`
}

function createBridgeScript(upstreamUrl: string, origin: string) {
  const safeBase = escapeHtml(upstreamUrl)
  const jsOrigin = JSON.stringify(origin)
  const jsBase = JSON.stringify(upstreamUrl)
  const jsPatterns = JSON.stringify(HOST_PATTERNS)
  const jsBlocked = JSON.stringify(BLOCKED_HOSTS)

  return `
<base href="${safeBase}" />
<style>
  #AdWidgetContainer,
  #ad720,
  .ad-container,
  .ad-wrapper,
  .popup,
  .overlay,
  [class*="ads"],
  [id*="ads"],
  [class*="banner"] {
    display: none !important;
    opacity: 0 !important;
    pointer-events: none !important;
  }
</style>
<script>
(() => {
  const workerOrigin = ${jsOrigin};
  const upstreamUrl = ${jsBase};
  const allowedPatterns = ${jsPatterns};
  const blockedPatterns = ${jsBlocked};
  const proxyPrefix = workerOrigin + '/proxy?url=';

  function matchesHost(hostname, pattern) {
    return hostname === pattern || hostname.endsWith('.' + pattern);
  }

  function resolveUrl(value, base = upstreamUrl) {
    try {
      return new URL(value, base).toString();
    } catch {
      return value;
    }
  }

  function isBlocked(urlValue) {
    try {
      const host = new URL(urlValue).hostname.toLowerCase();
      return blockedPatterns.some((pattern) => matchesHost(host, pattern));
    } catch {
      return true;
    }
  }

  function isAllowed(urlValue) {
    try {
      const host = new URL(urlValue).hostname.toLowerCase();
      return allowedPatterns.some((pattern) => matchesHost(host, pattern));
    } catch {
      return false;
    }
  }

  function proxify(value, referer = upstreamUrl) {
    if (!value || /^(data:|blob:|javascript:|about:|mailto:|tel:|#)/i.test(value)) return value;
    const absolute = resolveUrl(value, referer);
    if (!/^https:\/\//i.test(absolute)) return value;
    if (!isAllowed(absolute) || isBlocked(absolute) || /\/api\/(mercury|venus|skip-events)/i.test(absolute)) return 'about:blank';
    return proxyPrefix + encodeURIComponent(absolute) + '&referer=' + encodeURIComponent(referer);
  }

  function patchProperty(ctor, property) {
    if (!ctor || !ctor.prototype) return;
    const descriptor = Object.getOwnPropertyDescriptor(ctor.prototype, property);
    if (!descriptor || !descriptor.set || !descriptor.get) return;
    try {
      Object.defineProperty(ctor.prototype, property, {
        configurable: true,
        enumerable: descriptor.enumerable,
        get() { return descriptor.get.call(this); },
        set(value) { descriptor.set.call(this, proxify(String(value))); },
      });
    } catch {}
  }

  patchProperty(window.HTMLIFrameElement, 'src');
  patchProperty(window.HTMLScriptElement, 'src');
  patchProperty(window.HTMLLinkElement, 'href');
  patchProperty(window.HTMLImageElement, 'src');
  patchProperty(window.HTMLSourceElement, 'src');
  patchProperty(window.HTMLMediaElement, 'src');

  const nativeFetch = window.fetch ? window.fetch.bind(window) : null;
  if (nativeFetch) {
    window.fetch = (input, init) => {
      const source = typeof input === 'string' || input instanceof URL
        ? String(input)
        : input && input.url
          ? input.url
          : String(input);
      if (/\/api\/(mercury|venus|skip-events)/i.test(source)) {
        return Promise.resolve(new Response('', { status: 204 }));
      }
      const proxied = proxify(source);
      if (proxied === 'about:blank') {
        return Promise.resolve(new Response('', { status: 204 }));
      }
      if (typeof Request !== 'undefined' && input instanceof Request) {
        return nativeFetch(new Request(proxied, input), init);
      }
      return nativeFetch(proxied, init);
    };
  }

  const originalOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method, requestUrl, ...rest) {
    const stringUrl = String(requestUrl);
    if (/\/api\/(mercury|venus|skip-events)/i.test(stringUrl)) {
      return originalOpen.call(this, method, 'about:blank', ...rest);
    }
    return originalOpen.call(this, method, proxify(stringUrl), ...rest);
  };

  const originalAppendChild = Node.prototype.appendChild;
  Node.prototype.appendChild = function(node) {
    try {
      if (node && node.tagName === 'SCRIPT') {
        const src = node.getAttribute('src') || '';
        if (src && (/brightadnetwork|dcbbwymp1bhlf|googletagmanager|google-analytics|mc\.yandex|clarity|cloudflareinsights|googlesyndication/i.test(src) || /\/api\/(mercury|venus)/i.test(src))) {
          return node;
        }
      }
      if (node && (node.tagName === 'IFRAME' || node.tagName === 'IMG')) {
        const src = node.getAttribute('src') || '';
        if (src && /brightadnetwork|doubleclick|googlesyndication/i.test(src)) {
          return node;
        }
      }
    } catch {}
    return originalAppendChild.call(this, node);
  };

  const originalInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function(node, child) {
    try {
      if (node && node.tagName === 'SCRIPT') {
        const src = node.getAttribute('src') || '';
        if (src && (/brightadnetwork|dcbbwymp1bhlf|googletagmanager|google-analytics|mc\.yandex|clarity|cloudflareinsights|googlesyndication/i.test(src) || /\/api\/(mercury|venus)/i.test(src))) {
          return node;
        }
      }
    } catch {}
    return originalInsertBefore.call(this, node, child);
  };

  const originalSetAttribute = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function(name, value) {
    const attr = String(name).toLowerCase();
    if (['src', 'href', 'poster', 'action', 'data-src', 'data-href'].includes(attr)) {
      value = proxify(String(value));
    }
    return originalSetAttribute.call(this, name, value);
  };

  window.open = () => null;
  window.aclib = { runPop() {}, runBanner() {}, runInPagePush() {} };
  window.ym = () => {};
  window.clarity = () => {};

  try {
    const originalAssign = window.location.assign.bind(window.location);
    window.location.assign = (nextUrl) => {
      if (nextUrl && /brightadnetwork|doubleclick|googlesyndication|popads|popcash/i.test(String(nextUrl))) return;
      originalAssign(nextUrl);
    };
    const originalReplace = window.location.replace.bind(window.location);
    window.location.replace = (nextUrl) => {
      if (nextUrl && /brightadnetwork|doubleclick|googlesyndication|popads|popcash/i.test(String(nextUrl))) return;
      originalReplace(nextUrl);
    };
  } catch {}

  async function hydrateIframe(frame) {
    const source = frame.dataset.spaceSrc || frame.getAttribute('src');
    if (!source || frame.dataset.spaceHydrated === '1') return;
    frame.dataset.spaceHydrated = '1';
    frame.dataset.spaceSrc = source;
    frame.setAttribute('allow', 'autoplay; fullscreen; encrypted-media; picture-in-picture');
    frame.setAttribute('allowfullscreen', 'true');
    const proxied = proxify(source, upstreamUrl);
    if (!proxied || proxied === 'about:blank') return;

    try {
      const response = await fetch(proxied, { credentials: 'omit' });
      const contentType = response.headers.get('content-type') || '';
      if (/text\/html|application\/xhtml\+xml/i.test(contentType)) {
        const html = await response.text();
        frame.removeAttribute('src');
        frame.srcdoc = html;
      } else {
        frame.src = proxied;
      }
    } catch {
      frame.src = proxied;
    }
  }

  function patchNode(node) {
    if (!node || !node.getAttribute) return;
    if (node.tagName === 'IFRAME' || node.tagName === 'FRAME') {
      void hydrateIframe(node);
      return;
    }

    ['src', 'href', 'poster', 'action', 'data-src', 'data-href'].forEach((attribute) => {
      const value = node.getAttribute(attribute);
      if (!value) return;
      const nextValue = proxify(value, upstreamUrl);
      if (nextValue && nextValue !== value) {
        node.setAttribute(attribute, nextValue);
      }
    });
  }

  function getDocuments(rootWindow = window, bucket = []) {
    try { bucket.push(rootWindow.document); } catch {}
    const frames = rootWindow.frames || [];
    for (let index = 0; index < frames.length; index += 1) {
      try { getDocuments(frames[index], bucket); } catch {}
    }
    return bucket;
  }

  function getMediaElements() {
    return getDocuments().flatMap((doc) => Array.from(doc.querySelectorAll('video,audio')));
  }

  function clickPlayButtons() {
    getDocuments().forEach((doc) => {
      [
        '#playBtn',
        '#plybtn',
        '#pl_but',
        '.jw-display-icon-container',
        '.jw-icon-display',
        '.vjs-big-play-button',
        '[aria-label*="Play"]',
        '[title*="Play"]',
        '.play-button',
        '[class*="play"]'
      ].forEach((selector) => {
        doc.querySelectorAll(selector).forEach((node) => {
          try { node.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); } catch {}
        });
      });
    });
  }

  async function playAll() {
    let started = false;
    for (const media of getMediaElements()) {
      try {
        media.autoplay = true;
        media.playsInline = true;
        const attempt = media.play && media.play();
        if (attempt && typeof attempt.catch === 'function') {
          await attempt.catch(async () => {
            media.muted = true;
            await media.play().catch(() => {});
          });
        }
        started = true;
      } catch {}
    }
    clickPlayButtons();
    return started;
  }

  function getPrimaryMedia() {
    return getMediaElements()[0] || null;
  }

  window.__SPACE_TV_PLAYER__ = {
    play: () => playAll(),
    pause: () => { const media = getPrimaryMedia(); if (media) media.pause(); },
    toggle: async () => { const media = getPrimaryMedia(); if (media) { if (media.paused) { await playAll(); } else { media.pause(); } return; } await playAll(); },
    seekBy: (seconds) => { const media = getPrimaryMedia(); if (media && Number.isFinite(media.currentTime)) media.currentTime = Math.max(0, media.currentTime + seconds); },
    setCurrentTime: (seconds) => { const media = getPrimaryMedia(); if (media && Number.isFinite(seconds)) media.currentTime = Math.max(0, seconds); },
    setMuted: (muted) => { getMediaElements().forEach((media) => { media.muted = Boolean(muted); }); },
    setVolume: (volume) => { getMediaElements().forEach((media) => { media.volume = Math.max(0, Math.min(1, volume)); }); },
    setPlaybackRate: (rate) => { getMediaElements().forEach((media) => { media.playbackRate = rate; }); },
    setQuality: () => {},
    getState: () => {
      const media = getPrimaryMedia();
      if (!media) return { currentTime: 0, duration: 0, paused: false, buffered: 0 };
      const buffered = media.buffered && media.buffered.length > 0 ? media.buffered.end(media.buffered.length - 1) : 0;
      return {
        currentTime: media.currentTime || 0,
        duration: Number.isFinite(media.duration) ? media.duration : 0,
        paused: media.paused,
        buffered,
      };
    },
  };

  window.addEventListener('message', (event) => {
    const message = event && event.data;
    if (!message || message.type !== 'SPACE_TV_COMMAND') return;

    try {
      const player = window.jwplayer && typeof window.jwplayer === 'function' ? window.jwplayer() : null;
      switch (message.command) {
        case 'play':
          player && player.play && player.play();
          break;
        case 'pause':
          player && player.pause && player.pause();
          break;
        case 'toggle':
          if (player && player.getState && player.play && player.pause) {
            player.getState() === 'playing' ? player.pause() : player.play();
          }
          break;
        case 'seekBy':
          if (player && player.getPosition && player.seek) {
            player.seek(Math.max(0, player.getPosition() + Number(message.value || 0)));
          }
          break;
        case 'seekTo':
          if (player && player.seek) {
            player.seek(Math.max(0, Number(message.value || 0)));
          }
          break;
        case 'setVolume':
          if (player && player.setVolume) {
            player.setVolume(Math.round(Math.max(0, Math.min(1, Number(message.value || 0))) * 100));
          }
          break;
        case 'setMuted':
          if (player && player.setMute) {
            player.setMute(Boolean(message.value));
          }
          break;
        case 'setPlaybackRate':
          break;
        default:
          break;
      }
    } catch {}
  });

  function clean() {
    document.querySelectorAll('#AdWidgetContainer,#ad720,.ad-container,.ad-wrapper,.popup,.overlay,[class*="ads"],[id*="ads"],[class*="banner"],a[target="_blank"]').forEach((node) => node.remove());
    document.querySelectorAll('iframe,frame,video,audio,source,track,embed,img,script,link').forEach((node) => patchNode(node));
  }

  document.addEventListener('click', (event) => {
    const link = event.target && event.target.closest ? event.target.closest('a[target="_blank"]') : null;
    if (!link) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  clean();
  void playAll();

  const observer = new MutationObserver(() => {
    clean();
    void playAll();
  });

  observer.observe(document.documentElement || document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['src', 'href', 'poster', 'action', 'data-src', 'data-href'],
  });

  window.addEventListener('load', () => {
    clean();
    void playAll();
    try {
      const player = window.jwplayer && typeof window.jwplayer === 'function' ? window.jwplayer() : null;
      if (player && player.setVolume) {
        player.setVolume(100);
      }
      if (player && player.setMute) {
        player.setMute(false);
      }
    } catch {}
  });

  setInterval(() => {
    clean();
    void playAll();
    try {
      const player = window.jwplayer && typeof window.jwplayer === 'function' ? window.jwplayer() : null;
      if (player && player.setVolume) {
        player.setVolume(100);
      }
    } catch {}
  }, 1500);
})();
</script>`
}

function createProxyResponseHeaders(source: Headers, overrides: Record<string, string> = {}) {
  const headers = new Headers()
  const passthrough = ["accept-ranges", "content-length", "content-range", "content-type", "last-modified", "etag", "cache-control"]

  passthrough.forEach((key) => {
    const value = source.get(key)
    if (value) headers.set(key, value)
  })

  Object.entries(overrides).forEach(([key, value]) => headers.set(key, value))
  Object.entries(corsHeaders()).forEach(([key, value]) => headers.set(key, value))

  headers.delete("content-security-policy")
  headers.delete("x-frame-options")
  headers.delete("content-encoding")
  headers.delete("content-length")

  return headers
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;")
}
