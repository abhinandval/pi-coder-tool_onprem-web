import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export const REQUEST_TIMEOUT_MS = 15_000;
export const MAX_RESPONSE_BYTES = 4 * 1024 * 1024;
export const MAX_REDIRECTS = 3;

export function isNonGlobalIp(ip: string): boolean {
  const kind = isIP(ip);
  if (kind === 4) {
    const p = ip.split(".").map(Number); if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
    const [a, b, c] = p;
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 0 || b === 168)) || (a === 192 && b === 88 && c === 99) || (a === 198 && (b >= 18 && b <= 19 || b === 51 && c === 100)) || (a === 203 && b === 0 && c === 113) || a >= 224;
  }
  if (kind !== 6) return true;
  const lower = ip.toLowerCase().replace(/^\[|\]$/g, "");
  const groups = lower.split("::"); if (groups.length > 2) return true;
  const left = groups[0] ? groups[0].split(":") : []; const right = groups[1] ? groups[1].split(":") : [];
  const values = [...left, ...Array(8 - left.length - right.length).fill("0"), ...right].map((x) => parseInt(x, 16));
  if (values.length !== 8 || values.some((x) => !Number.isInteger(x) || x < 0 || x > 0xffff)) return true;
  const [first, second] = values;
  return values.every((x) => x === 0) || values.slice(0, 7).every((x) => x === 0) && values[7] === 1 || (first & 0xfe00) === 0xfc00 || (first & 0xffc0) === 0xfe80 || (first & 0xff00) === 0xff00 || (first === 0x2001 && [0, 1, 2, 0x10, 0x20].includes(second)) || (first === 0x2001 && second === 0xdb8);
}

function remaining(deadline: number): number { const ms = deadline - Date.now(); if (ms <= 0) throw new Error("Request timed out"); return ms; }

export async function hostIsSafe(hostname: string, deadline: number): Promise<boolean> {
  const h = hostname.toLowerCase().replace(/[\[\]]/g, "");
  if (h === "localhost" || h.endsWith(".localhost")) return false;
  if (isIP(h) && isNonGlobalIp(h)) return false;
  try {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const addresses = await Promise.race([lookup(h, { all: true }), new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("DNS timeout")), remaining(deadline)); })]);
      return addresses.length > 0 && addresses.every((a) => !isNonGlobalIp(a.address));
    } finally { if (timer) clearTimeout(timer); }
  } catch { return false; }
}

async function readLimitedBody(response: Response): Promise<Uint8Array> {
  const declared = Number(response.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_RESPONSE_BYTES) throw new Error("Response exceeds the 4 MiB limit");
  if (!response.body) throw new Error("Response had no body");
  const reader = response.body.getReader(); const chunks: Uint8Array[] = []; let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      const chunk = value ?? new Uint8Array(); total += chunk.byteLength;
      if (total > MAX_RESPONSE_BYTES) { await reader.cancel(); throw new Error("Response exceeds the 4 MiB limit"); }
      chunks.push(chunk);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total); let offset = 0; for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; } return bytes;
}

export interface SafeFetchResult { url: string; contentType: string; body: Uint8Array; }

export async function safeFetch(rawUrl: string, signal?: AbortSignal): Promise<SafeFetchResult> {
  const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  if (signal) signal.addEventListener("abort", () => controller.abort(signal.reason), { once: true });
  let url = rawUrl;
  try {
    for (let hops = 0; ; hops++) {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:") throw new Error("Only HTTPS URLs are allowed");
      if (parsed.username || parsed.password) throw new Error("Credential-bearing URLs are not allowed");
      if (!(await hostIsSafe(parsed.hostname, Date.now() + REQUEST_TIMEOUT_MS))) throw new Error(`Blocked: ${parsed.hostname} resolves to a private or loopback address`);
      const response = await fetch(parsed, { redirect: "manual", signal: controller.signal, headers: { "user-agent": "Mozilla/5.0 (compatible; pi-onprem-web/1.0)", accept: "text/html,text/plain,application/json,application/xml,*/*" } });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location"); if (!location) return { url, contentType: response.headers.get("content-type") ?? "", body: await readLimitedBody(response) };
        if (hops >= MAX_REDIRECTS) throw new Error("Too many redirects");
        url = new URL(location, url).toString(); continue;
      }
      if (!response.ok) throw new Error(`HTTP ${response.status} ${response.statusText}`);
      const contentType = response.headers.get("content-type") ?? "";
      if (/^(image|video|audio)\//i.test(contentType)) throw new Error(`Unsupported content type: ${contentType}`);
      return { url: response.url || url, contentType, body: await readLimitedBody(response) };
    }
  } catch (error) {
    if (controller.signal.aborted) throw new Error("Request timed out");
    throw error;
  } finally { clearTimeout(timeout); }
}
