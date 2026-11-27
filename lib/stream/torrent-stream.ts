import { Capacitor } from "@capacitor/core"

const TorrentStream = Capacitor.Plugins.TorrentStream as any

export type TorrentStreamStatus = {
  status: 'idle' | 'streaming' | 'error' | 'unsupported' | 'playing' | 'loading';
  streamUrl?: string;
  error?: string;
  progress?: {
    downloadSpeed: number;
    uploadSpeed: number;
    progress: number;
    seeds: number;
    peers: number;
  };
  results?: string;
  count?: number;
  contentId?: string;
  magnetUri?: string;
  season?: number;
  episode?: number;
}

export interface TorrentStreamStatusLegacy {
  isStreaming: boolean
  streamUrl: string
  port: number
}

export interface TorrentStreamProgress {
  isStreaming: boolean
}

export async function startTorrentStream(magnetUri: string): Promise<{ status: string; streamUrl: string }> {
  if (!Capacitor.isNativePlatform()) {
    throw new Error("Torrent streaming is only available on native platforms")
  }

  const result = await TorrentStream.startStream({ magnetUri })
  return result
}

export async function stopTorrentStream(): Promise<{ status: string }> {
  if (!Capacitor.isNativePlatform()) {
    return { status: "not_native" }
  }

  const result = await TorrentStream.stopStream()
  return result
}

export async function getTorrentStreamStatus(): Promise<TorrentStreamStatus> {
  if (!Capacitor.isNativePlatform()) {
    return { status: 'unsupported' }
  }

  const result = await TorrentStream.getStatus()
  return result
}

export async function getTorrentStreamProgress(): Promise<TorrentStreamProgress> {
  if (!Capacitor.isNativePlatform()) {
    return { isStreaming: false }
  }

  const result = await TorrentStream.getProgress()
  return result
}

export function getLocalStreamUrl(file: string): string {
  return `http://127.0.0.1:8090/stream?file=${encodeURIComponent(file)}`
}

/**
 * Search for torrents on UIndex
 */
export async function searchTorrents(
  query: string,
  category?: number
): Promise<TorrentStreamStatus> {
  if (!Capacitor.isNativePlatform()) {
    return { status: 'unsupported' };
  }

  try {
    const result = await TorrentStream.searchTorrents({
      query,
      category: category ?? 0,
    });
    return result as unknown as TorrentStreamStatus;
  } catch (error: any) {
    console.error('[TorrentStream] searchTorrents failed:', error);
    return { status: 'error', error: error.message };
  }
}

/**
 * Launch native ExoPlayer with a stream URL
 */
export async function playWithNativePlayer(
  streamUrl: string,
  title?: string
): Promise<TorrentStreamStatus> {
  if (!Capacitor.isNativePlatform()) {
    return { status: 'unsupported' };
  }

  try {
    const result = await TorrentStream.playWithNativePlayer({
      streamUrl,
      title: title ?? 'Unknown',
    });
    return result as unknown as TorrentStreamStatus;
  } catch (error: any) {
    console.error('[TorrentStream] playWithNativePlayer failed:', error);
    return { status: 'error', error: error.message };
  }
}

/**
 * Start torrent stream and play with native ExoPlayer
 */
export async function startStreamAndPlay(
  magnetUri: string,
  title?: string,
  extras?: { contentId?: string; season?: number; episode?: number }
): Promise<TorrentStreamStatus> {
  if (!Capacitor.isNativePlatform()) {
    return { status: 'unsupported' };
  }

  try {
    const result = await TorrentStream.startStreamAndPlay({
      magnetUri,
      title: title ?? 'Unknown',
      contentId: extras?.contentId ?? title ?? 'Unknown',
      season: extras?.season ?? 0,
      episode: extras?.episode ?? 0,
    });
    return result as unknown as TorrentStreamStatus;
  } catch (error: any) {
    console.error('[TorrentStream] startStreamAndPlay failed:', error);
    return { status: 'error', error: error.message };
  }
}

/**
 * Get UIndex category for content type
 */
export function getUIndexCategory(type: string): number {
  switch (type.toLowerCase()) {
    case 'movie':
      return 1;
    case 'tv':
    case 'tvshow':
    case 'episode':
      return 2;
    case 'anime':
      return 7;
    default:
      return 0;
  }
}
