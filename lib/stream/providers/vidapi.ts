import type {
  ProviderCapabilities,
  ProviderRequest,
  StreamProvider,
  StreamSource,
} from "./types";

export class VidApiProvider implements StreamProvider {
  readonly id = "vidapi";
  readonly label = "VidAPI";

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
    const embedUrl = `https://vaplayer.ru/embed/movie/${request.tmdbId}`;
    return [buildSource(request, embedUrl, this.id)];
  }

  async episodeStreams(request: ProviderRequest): Promise<StreamSource[]> {
    const embedUrl =
      request.mediaType === "anime"
        ? `https://vaplayer.ru/embed/tv/${request.tmdbId}/${request.season || 1}/1`
        : `https://vaplayer.ru/embed/tv/${request.tmdbId}/${request.season || 1}/${request.episode || 1}`;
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