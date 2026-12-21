export interface RetryOptions {
  attempts?: number;
  baseDelayMs?: number;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, url: string) {
    super(`HTTP ${status} for ${url}`);
    this.status = status;
  }

  get retryable(): boolean {
    return this.status === 408 || this.status === 429 || this.status >= 500;
  }
}

const USER_AGENT = "waar-is-mijn-fiets-pipeline/0.1 (open data)";

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

export async function fetchWithRetry(url: string, { attempts = 5, baseDelayMs = 1000, fetchImpl = fetch, sleep = wait }: RetryOptions = {}): Promise<Response> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetchImpl(url, { headers: { "user-agent": USER_AGENT } });
      if (response.ok) return response;
      throw new HttpError(response.status, url);
    } catch (error) {
      if (error instanceof HttpError && !error.retryable) throw error;
      lastError = error;
    }
    if (attempt < attempts) await sleep(baseDelayMs * 2 ** (attempt - 1));
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

export async function fetchJson<T>(url: string, options?: RetryOptions): Promise<T> {
  return (await (await fetchWithRetry(url, options)).json()) as T;
}
