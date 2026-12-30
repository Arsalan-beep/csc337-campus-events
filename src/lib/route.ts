import "server-only";
import type { Logger } from "pino";
import { ApiError } from "./api";
import { CORRELATION_HEADER, resolveCorrelationId } from "./correlation";
import { logger } from "./logger";

interface Extras<P> {
  params: P;
  correlationId: string;
  log: Logger;
}

/**
 * Wraps a Route Handler: gives it a logger bound to the request's correlation ID,
 * logs the outcome, and turns thrown errors into { error, message } JSON.
 */
export function route<P = Record<string, never>>(handler: (req: Request, extras: Extras<P>) => Promise<Response>) {
  return async (req: Request, context: { params: Promise<P> }): Promise<Response> => {
    const correlationId = resolveCorrelationId(req.headers.get(CORRELATION_HEADER));
    const log = logger.child({ correlationId, method: req.method, path: new URL(req.url).pathname });
    const startedAt = performance.now();

    let res: Response;
    try {
      res = await handler(req, { params: await context?.params, correlationId, log });
    } catch (err) {
      if (err instanceof ApiError) {
        res = Response.json({ error: err.code, message: err.message }, { status: err.status });
      } else {
        log.error({ err }, "unhandled error");
        res = Response.json({ error: "INTERNAL_ERROR", message: "Something went wrong" }, { status: 500 });
      }
    }
    log.info({ status: res.status, durationMs: Math.round(performance.now() - startedAt) }, "request completed");
    return res;
  };
}
