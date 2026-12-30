import "server-only";
import { CORRELATION_HEADER } from "./correlation";
import { logger } from "./logger";

/** An error answer from the booking API. `message` is written for the user. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code = "API_ERROR",
  ) {
    super(message);
  }
}

interface ApiOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string;
  correlationId?: string;
  /** Seconds to cache the answer (ISR). Without it, the answer is never cached. */
  revalidate?: number;
  timeoutMs?: number;
}

function baseUrl() {
  const url = process.env.API_BASE_URL;
  if (!url) throw new Error("Missing environment variable API_BASE_URL. See .env.example");
  return url.replace(/\/+$/, "").replace(/\/api\/v1$/, "");
}

/** The only place that talks to the booking API. Runs on the server only. */
export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { method = "GET", body, token, correlationId, revalidate, timeoutMs = 15_000 } = options;
  const log = logger.child({ correlationId, api: `${method} /api/v1${path}` });
  const startedAt = performance.now();
  const durationMs = () => Math.round(performance.now() - startedAt);

  let res: Response;
  try {
    res = await fetch(`${baseUrl()}/api/v1${path}`, {
      method,
      headers: {
        ...(body !== undefined && { "content-type": "application/json" }),
        ...(token && { authorization: `Bearer ${token}` }),
        ...(correlationId && { [CORRELATION_HEADER]: correlationId }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
      ...(revalidate === undefined ? { cache: "no-store" } : { next: { revalidate } }),
    });
  } catch (err) {
    log.error({ err, durationMs: durationMs() }, "api unreachable");
    throw new ApiError(503, "The booking service cannot be reached right now. Please try again shortly.", "API_DOWN");
  }

  log.info({ status: res.status, durationMs: durationMs() }, "api call finished");
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.message ?? "The booking service returned an error.", data?.error);
  return data as T;
}
