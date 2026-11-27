export type StreamFormat = "hls" | "dash" | "mp4" | "webm" | "mkv" | "embed" | "unknown";

export interface SubtitleTrack {
  url: string;
  language?: string;
  label?: string;
  format?: "vtt" | "srt" | "unknown";
}

export interface AudioTrack {
  language?: string;
  label?: string;
}

export interface StreamSource {
  provider: string;
  url: string;
  format: StreamFormat;
  quality?: string;
  label?: string;
  headers?: Record<string, string>;
  subtitles?: SubtitleTrack[];
  audioTracks?: AudioTrack[];
  expiresAt?: number;
  isDirect?: boolean;
  /** For embed providers: URL of the iframe proxy */
  proxyUrl?: string;
  /** For native torrent: raw magnet URI */
  magnetUri?: string;
  mediaType?: "movie" | "tv" | "anime";
  tmdbId?: number;
  season?: number;
  episode?: number;
  animeNumber?: number;
  animeVariant?: "sub" | "dub";
}

export interface ProviderCapabilities {
  supportsSearch: boolean;
  supportsMovieStreams: boolean;
  supportsEpisodeStreams: boolean;
  supportsTorrent: boolean;
  platforms: Array<"web" | "native" | "tizen">;
}

export type ProviderRequestType = "movie" | "tv" | "anime";

export interface ProviderRequest {
  mediaType: ProviderRequestType;
  tmdbId: number;
  title?: string;
  year?: number;
  season?: number;
  episode?: number;
  animeNumber?: number;
  animeVariant?: "sub" | "dub";
  animeFallback?: boolean;
}

export interface StreamProvider {
  readonly id: string;
  readonly label: string;
  capabilities(): ProviderCapabilities;
  search?(query: string, category?: number): Promise<Array<Record<string, unknown>>>;
  movieStreams(request: ProviderRequest): Promise<StreamSource[]>;
  episodeStreams(request: ProviderRequest): Promise<StreamSource[]>;
}