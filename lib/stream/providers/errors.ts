export type ProviderErrorCode =
  | "NOT_FOUND"
  | "NO_STREAM"
  | "NETWORK_ERROR"
  | "TIMEOUT"
  | "INVALID_RESPONSE"
  | "UNSUPPORTED"
  | "UNKNOWN";

export class ProviderError extends Error {
  constructor(
    public provider: string,
    public code: ProviderErrorCode,
    message: string
  ) {
    super(message);
    this.name = "ProviderError";
  }
}