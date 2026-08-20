export function parseSearxngUrl(value: string | undefined): URL {
  if (!value?.trim()) throw new Error("PI_SEARXNG_URL is not set. Export it before starting Pi.");
  let url: URL;
  try { url = new URL(value.trim()); } catch { throw new Error("PI_SEARXNG_URL must be an absolute HTTP(S) URL"); }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error("PI_SEARXNG_URL must be an HTTP(S) endpoint without credentials, query, or fragment");
  }
  return url;
}

export function getSearxngUrl(): URL {
  return parseSearxngUrl(process.env.PI_SEARXNG_URL);
}

