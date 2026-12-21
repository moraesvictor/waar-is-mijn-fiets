import { setDefaultResultOrder } from "node:dns";
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";

export interface RetryOptions {
  attempts?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
  log?: (line: string) => void;
}

export class HttpError extends Error {
  readonly status: number;
  readonly retryAfterMs: number | null;

  constructor(status: number, url: string, retryAfterMs: number | null = null) {
    super(`HTTP ${status} for ${url}`);
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }

  get retryable(): boolean {
    return this.status === 408 || this.status === 429 || this.status >= 500;
  }
}

export const CONNECT_ATTEMPT_TIMEOUT_MS = 10_000;

export function preferIpv4(): void {
  setDefaultResultOrder("ipv4first");
  setDefaultAutoSelectFamilyAttemptTimeout(CONNECT_ATTEMPT_TIMEOUT_MS);
}

const USER_AGENT = "waar-is-mijn-fiets-pipeline/0.1 (open data)";
const NETWORK_CODES = new Set(["ETIMEDOUT", "ECONNRESET", "ECONNREFUSED", "ENETUNREACH", "EHOSTUNREACH", "EAI_AGAIN", "EPIPE", "UND_ERR_CONNECT_TIMEOUT", "UND_ERR_SOCKET", "UND_ERR_HEADERS_TIMEOUT"]);
const MAX_RETRY_AFTER_MS = 60_000;

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const stderr = (line: string) => process.stderr.write(`${line}\n`);

interface ErrorLike {
  message?: string;
  code?: string;
  address?: string;
  port?: number;
  cause?: unknown;
  errors?: unknown[];
}

function leafErrors(error: unknown): ErrorLike[] {
  if (typeof error !== "object" || error === null) return [];
  const node = error as ErrorLike;
  if (Array.isArray(node.errors) && node.errors.length > 0) return node.errors.flatMap(leafErrors);
  if (node.cause !== undefined) {
    const nested = leafErrors(node.cause);
    if (nested.length > 0) return nested;
  }
  return [node];
}

export function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError && error.message === "fetch failed") return true;
  return leafErrors(error).some((leaf) => leaf.code !== undefined && NETWORK_CODES.has(leaf.code));
}

export function describeError(error: unknown): string {
  if (error instanceof HttpError) return `HTTP ${error.status}`;
  const head = error instanceof Error ? error.message : String(error);
  const details = leafErrors(error)
    .filter((leaf) => leaf !== error && leaf.code !== undefined)
    .map((leaf) => (leaf.address ? `${leaf.code} ${leaf.address}${leaf.port ? `:${leaf.port}` : ""}` : `${leaf.code}`));
  return details.length > 0 ? `${head} (${[...new Set(details)].join(", ")})` : head;
}

export function parseRetryAfter(value: string | null, now = Date.now()): number | null {
  if (value === null || value.trim() === "") return null;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(value);
  return Number.isNaN(date) ? null : Math.max(0, date - now);
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

export async function fetchWithRetry(
  url: string,
  { attempts = 6, baseDelayMs = 2000, maxDelayMs = 30_000, fetchImpl = fetch, sleep = wait, random = Math.random, log = stderr }: RetryOptions = {},
): Promise<Response> {
  const host = hostOf(url);
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    let retryAfterMs: number | null = null;
    try {
      const response = await fetchImpl(url, { headers: { "user-agent": USER_AGENT } });
      if (response.ok) return response;
      throw new HttpError(response.status, url, parseRetryAfter(response.headers.get("retry-after")));
    } catch (error) {
      if (error instanceof HttpError) {
        if (!error.retryable) throw error;
        retryAfterMs = error.retryAfterMs;
      } else if (!isNetworkError(error)) {
        throw error;
      }
      lastError = error;
    }
    if (attempt === attempts) break;
    const backoff = Math.min(maxDelayMs, baseDelayMs * 2 ** (attempt - 1));
    const delay = retryAfterMs !== null ? Math.min(retryAfterMs, MAX_RETRY_AFTER_MS) : Math.round(backoff * (0.5 + random() / 2));
    log(`${host}: attempt ${attempt} of ${attempts} failed (${describeError(lastError)}), retrying in ${(delay / 1000).toFixed(1)} s`);
    await sleep(delay);
  }
  throw new Error(`Giving up on ${host} after ${attempts} attempts: ${describeError(lastError)}`, { cause: lastError });
}

export async function fetchJson<T>(url: string, options?: RetryOptions): Promise<T> {
  return (await (await fetchWithRetry(url, options)).json()) as T;
}
