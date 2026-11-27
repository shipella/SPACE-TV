export * from "./types";
export * from "./errors";
export * from "./manager";
export * from "./vidapi";
export * from "./cinesrc";
export * from "./torrent";

import type { StreamProvider } from "./types";
import { StreamProviderManager } from "./manager";
import { TorrentProvider } from "./torrent";
import { VidApiProvider } from "./vidapi";
import { CineSrcProvider } from "./cinesrc";

export function createDefaultProviderSet(): StreamProvider[] {
  return [new TorrentProvider(), new VidApiProvider(), new CineSrcProvider()];
}

export const streamProviderManager = new StreamProviderManager();

// torrent FIRST so native always tries the guaranteed-play path first, embeds only if torrent unsupported/fails
createDefaultProviderSet().forEach((p) => streamProviderManager.register(p));