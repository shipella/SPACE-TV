import type {
  ProviderCapabilities,
  ProviderRequest,
  StreamProvider,
  StreamSource,
} from "./types";

export class CineSrcProvider implements StreamProvider {
  readonly id = "cinesrc";
  readonly label = "CineSrc";

  capabilities(): ProviderCapabilities {
    return {
      supportsSearch: false,
      supportsMovieStreams: true,
      supportsEpisodeStreams: true,
      supportsTorrent: false,
      platforms: ["web", "native", "tizen"],
    };
  }

  async movieStreams(request: ProviderRequest): Promise<StreamSource[]> {
    const embedUrl = `https://cinesrc.st/embed/movie/${request.tmdbId}`;
    return [buildSource(request, embedUrl, this.id)];
  }

  async episodeStreams(request: ProviderRequest): Promise<StreamSource[]> {
    const embedUrl =
      request.mediaType === "anime"
        ? `https://cinesrc.st/embed/tv/${request.tmdbId}?s=${request.season || 1}&e=1`
        : `https://cinesrc.st/embed/tv/${request.tmdbId}?s=${request.season || 1}&e=${request.episode || 1}`;
    return [buildSource(request, embedUrl, this.id)];
  }
}

function buildSource(
  request: ProviderRequest,
  embedUrl: string,
  provider: string
): StreamSource {
  return {
    provider,
    url: embedUrl,
    format: "embed",
    isDirect: false,
    proxyUrl: `./jw-proxy.html?src=${encodeURIComponent(embedUrl)}`,
    mediaType: request.mediaType,
    tmdbId: request.tmdbId,
    season: request.season,
    episode: request.episode,
    animeNumber: request.animeNumber,
    animeVariant: request.animeVariant,
  };
}