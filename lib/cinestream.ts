import { Capacitor, CapacitorHttp } from "@capacitor/core"

const CINESTREAM_HOST = "cinestream-api.p.rapidapi.com"
const CINESTREAM_BASE = `https://${CINESTREAM_HOST}`

function getHeaders() {
  const apiKey = process.env.NEXT_PUBLIC_RAPIDAPI_KEY

  if (!apiKey) {
    throw new Error("RapidAPI key is missing")
  }

  return {
    "X-RapidAPI-Key": apiKey,
    "X-RapidAPI-Host": CINESTREAM_HOST,
  }
}

function hardenHtml(html: string) {
  const blocker = `
<script>
window.open = () => null;
document.addEventListener('click', function(event) {
  var target = event.target;
  var link = target && target.closest ? target.closest('a') : null;
  if (!link) return;
  if (link.target === '_blank' || link.href) {
    event.preventDefault();
    event.stopPropagation();
  }
}, true);
</script>`

  if (html.includes("</body>")) {
    return html.replace("</body>", `${blocker}</body>`)
  }

  return `${html}${blocker}`
}

export async function fetchCineStreamMoviePlayerHtml(tmdbId: number) {
  const url = `${CINESTREAM_BASE}/player/${tmdbId}`
  const headers = getHeaders()

  let html: string

  if (Capacitor.isNativePlatform()) {
    const response = await CapacitorHttp.get({
      url,
      headers,
      responseType: "text",
    })

    html = typeof response.data === "string" ? response.data : JSON.stringify(response.data)
  } else {
    const response = await fetch(url, { headers })

    if (!response.ok) {
      throw new Error(`CineStream request failed: ${response.status}`)
    }

    html = await response.text()
  }

  return hardenHtml(html)
}
