import { Capacitor } from "@capacitor/core";
import { searchTorrents, startStreamAndPlay, getUIndexCategory } from "../torrent-stream";
import { ProviderError } from "./errors";
import type {
  ProviderCapabilities,
  ProviderRequest,
  StreamProvider,
  StreamSource,
} from "./types";

interface TorrentResult {
  title: string;
  magnetUri: string;
  size?: number;
  seeds: number;
  leeches?: number;
}

export class TorrentProvider implements StreamProvider {
  readonly id = "torrent";
  readonly label = "Torrent";

  capabilities(): ProviderCapabilities {
    return {
      supportsSearch: true,
      supportsMovieStreams: true,
      supportsEpisodeStreams: true,
      supportsTorrent: true,
      platforms: ["native"],
    };
  }

  async search(query: string, category?: number): Promise<Array<Record<string, unknown>>> {
    const result = await searchTorrents(query, category);
    if (result.status === "error" || result.status === "unsupported") {
      throw new ProviderError("torrent", "NETWORK_ERROR", result.error || "Torrent search failed");
    }
    if (!result.results) return [];
    try {
      const parsed = JSON.parse(result.results);
      return Array.isArray(parsed) ? (parsed as Array<Record<string, unknown>>) : [];
    } catch {
      return [];
    }
  }

  async movieStreams(request: ProviderRequest): Promise<StreamSource[]> {
    return this.resolve("movie", request);
  }

  async episodeStreams(request: ProviderRequest): Promise<StreamSource[]> {
    return this.resolve("episode", request);
  }

  private async resolve(
    kind: "movie" | "episode",
    request: ProviderRequest
  ): Promise<StreamSource[]> {
    if (!Capacitor.isNativePlatform()) {
      throw new ProviderError("torrent", "UNSUPPORTED", "Torrent streaming is only available on native platforms");
    }

    const query =
      kind === "movie"
        ? request.title
          ? `${request.title} ${request.year ?? ""}`.trim()
          : `movie tmdb ${request.tmdbId}`
        : request.mediaType === "anime"
          ? `anime tmdb ${request.tmdbId} ${request.animeNumber || 1}`
          : `tv tmdb ${request.tmdbId} season ${request.season || 1} episode ${request.episode || 1}`;

    const category =
      request.mediaType === "anime" ? getUIndexCategory("anime") : getUIndexCategory(kind === "movie" ? "movie" : "tv");

    const searchResult = await searchTorrents(query, category);
    if (searchResult.status === "error" || searchResult.status === "unsupported") {
      throw new ProviderError("torrent", "NETWORK_ERROR", searchResult.error || "Torrent search failed");
    }

    let results: TorrentResult[] = [];
    if (searchResult.results) {
      try {
        const parsed = JSON.parse(searchResult.results);
        if (Array.isArray(parsed)) results = parsed as TorrentResult[];
      } catch {
        results = [];
      }
    }

    const best = results
      .filter((r) => typeof r === "object" && r !== null && r.seeds > 0)
      .sort((a, b) => b.seeds - a.seeds)[0];

    if (!best) {
      throw new ProviderError("torrent", "NO_STREAM", "No torrents found");
    }

    const playResult = await startStreamAndPlay(best.magnetUri, request.title ?? "Unknown", {
      contentId: String(request.tmdbId),
      season: request.season,
      episode: request.episode,
    });

    if (playResult.status !== "playing" && playResult.status !== "loading") {
      throw new ProviderError("torrent", "NO_STREAM", playResult.error || "Failed to start torrent stream");
    }

    return [
      {
        provider: "torrent",
        url: "http://127.0.0.1:8090/stream",
        format: "mp4",
        isDirect: true,
        magnetUri: best.magnetUri,
        mediaType: request.mediaType,
        tmdbId: request.tmdbId,
        season: request.season,
        episode: request.episode,
        animeNumber: request.animeNumber,
        animeVariant: request.animeVariant,
      },
    ];
  }
}