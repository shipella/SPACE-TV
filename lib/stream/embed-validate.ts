export async function validateEmbedSource(url: string, timeoutMs = 10000): Promise<boolean> {
  try {
    const hostname = new URL(url).hostname;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      await fetch(url, {
        mode: "no-cors",
        cache: "no-store",
        redirect: "follow",
        signal: controller.signal,
      });
      clearTimeout(timer);
      return true;
    } catch (error) {
      clearTimeout(timer);
      if ((error as { name?: string })?.name === "AbortError") return false;
      return true;
    }
  } catch {
    return true;
  }
}