import { getSearxngUrl } from "../config.js";

export interface SearchOptions { maxResults: number; categories: string; language: string; safeSearch: number; timeRange?: string; allowedDomains?: string[]; blockedDomains?: string[]; recencyWeight: number }
export interface SearchResult { url: string; title: string; snippet: string; publishedDate?: string; relevance: number }

function parseDate(value?: string): number | null { if (!value) return null; const date = Date.parse(value); return Number.isNaN(date) ? null : date; }
function recency(value: number): number { const days = (Date.now() - value) / 86400000; return days < 0 ? 1 : 1 / (1 + days / 30); }
function matches(host: string, domains: string[]): boolean { const h = host.toLowerCase(); return domains.some((domain) => { const d = domain.toLowerCase(); return h === d || h.endsWith(`.${d}`); }); }

export function rankResults(results: SearchResult[], weight: number, maxResults: number): SearchResult[] {
  const dates = results.map((r) => parseDate(r.publishedDate)).filter((v): v is number => v !== null);
  const neutral = dates.length ? dates.reduce((a, b) => a + recency(b), 0) / dates.length : 0.5;
  const maxScore = Math.max(1, ...results.map((r) => r.relevance));
  return results.map((r) => { const date = parseDate(r.publishedDate); const score = (1 - weight) * (r.relevance / maxScore) + weight * (date === null ? neutral : recency(date)); return { ...r, relevance: score }; }).sort((a, b) => b.relevance - a.relevance).slice(0, maxResults);
}

export async function searchSearxng(query: string, options: SearchOptions, signal?: AbortSignal): Promise<SearchResult[]> {
  const endpoint = getSearxngUrl(); const url = new URL(endpoint); url.search = new URLSearchParams({ q: query, format: "json", categories: options.categories, language: options.language, safesearch: String(options.safeSearch), ...(options.timeRange ? { time_range: options.timeRange } : {}) }).toString();
  const response = await fetch(url, { signal: signal ?? AbortSignal.timeout(10_000), headers: { accept: "application/json" } });
  if (!response.ok) throw new Error(`SearXNG returned HTTP ${response.status} ${response.statusText}`);
  const data: unknown = await response.json();
  if (!data || typeof data !== "object" || !Array.isArray((data as { results?: unknown }).results)) throw new Error("SearXNG returned an invalid response");
  const seen = new Set<string>(); const parsed: SearchResult[] = [];
  for (const value of (data as { results: unknown[] }).results) {
    if (!value || typeof value !== "object") continue; const item = value as Record<string, unknown>; if (typeof item.url !== "string") continue;
    let parsedUrl: URL; try { parsedUrl = new URL(item.url); } catch { continue; }
    if (!["http:", "https:"].includes(parsedUrl.protocol) || parsedUrl.username || parsedUrl.password || seen.has(item.url)) continue; seen.add(item.url);
    if (options.allowedDomains?.length && !matches(parsedUrl.hostname, options.allowedDomains)) continue;
    if (options.blockedDomains?.length && matches(parsedUrl.hostname, options.blockedDomains)) continue;
    parsed.push({ url: item.url, title: typeof item.title === "string" && item.title.trim() ? item.title : "(no title)", snippet: typeof item.content === "string" ? item.content.slice(0, 300) : "", ...(typeof item.publishedDate === "string" ? { publishedDate: item.publishedDate } : {}), relevance: typeof item.score === "number" && Number.isFinite(item.score) && item.score >= 0 ? item.score : 0 });
  }
  return rankResults(parsed, options.recencyWeight, options.maxResults);
}
