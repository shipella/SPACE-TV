import { validateEmbedSource } from "../embed-validate";
import { ProviderError } from "./errors";
import type { ProviderRequest, StreamProvider, StreamSource } from "./types";

export interface StreamResolutionResult {
  sources: StreamSource[];
  usedProviders: string[];
  errors: Array<{ provider: string; code: string; message: string }>;
}

const PROVIDER_TIMEOUT_MS = 12_000;

function withTimeout<T>(provider: StreamProvider, task: () => Promise<T>): Promise<T> {
  const controller = new AbortController();
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      controller.abort();
      reject(new ProviderError(provider.id, "TIMEOUT", `Provider timed out after ${PROVIDER_TIMEOUT_MS}ms`));
    }, PROVIDER_TIMEOUT_MS);

    Promise.resolve()
      .then(task)
      .then(
        (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        (error) => {
          clearTimeout(timer);
          if (error instanceof ProviderError) {
            reject(error);
          } else {
            reject(new ProviderError(provider.id, "UNKNOWN", error instanceof Error ? error.message : String(error)));
          }
        }
      );
  });
}

export class StreamProviderManager {
  private providers: StreamProvider[] = [];

  register(provider: StreamProvider): void {
    this.providers.push(provider);
  }

  getProvider(id: string): StreamProvider | undefined {
    return this.providers.find((p) => p.id === id);
  }

  getProviders(): StreamProvider[] {
    return this.providers.slice();
  }

  async getMovieStreams(request: ProviderRequest, opts?: { validate?: boolean }): Promise<StreamResolutionResult> {
    return this.resolveSources(request, opts);
  }

  async getEpisodeStreams(request: ProviderRequest, opts?: { validate?: boolean }): Promise<StreamResolutionResult> {
    return this.resolveSources(request, opts);
  }

  private async resolveSources(
    request: ProviderRequest,
    opts?: { validate?: boolean }
  ): Promise<StreamResolutionResult> {
    const usedProviders: string[] = [];
    const errors: StreamResolutionResult["errors"] = [];

    for (const provider of this.providers) {
      usedProviders.push(provider.id);

      try {
        const sources = await withTimeout(provider, () =>
          request.mediaType === "tv" || request.mediaType === "anime"
            ? provider.episodeStreams(request)
            : provider.movieStreams(request)
        );

        if (!sources || sources.length === 0) {
          errors.push({ provider: provider.id, code: "NO_STREAM", message: "Provider returned no streams" });
          continue;
        }

        const accepted: StreamSource[] = [];
        for (const source of sources) {
          if (source.format === "embed" && opts?.validate !== false) {
            if (await validateEmbedSource(source.url)) {
              accepted.push(source);
            }
          } else {
            accepted.push(source);
          }
        }

        if (accepted.length === 0) {
          errors.push({ provider: provider.id, code: "NO_STREAM", message: "Embed unreachable" });
          continue;
        }

        return { sources: accepted, usedProviders, errors };
      } catch (error) {
        if (error instanceof ProviderError) {
          errors.push({ provider: error.provider, code: error.code, message: error.message });
        } else {
          errors.push({
            provider: provider.id,
            code: "UNKNOWN",
            message: error instanceof Error ? error.message : String(error),
          });
        }
      }
    }

    return { sources: [], usedProviders, errors };
  }
}