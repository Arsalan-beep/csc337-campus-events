export const CORRELATION_HEADER = "x-correlation-id";

/**
 * Keeps the caller's ID when it is well formed, otherwise creates one.
 * Spaces and line breaks are refused, so nobody can forge log lines through the header.
 */
export function resolveCorrelationId(incoming: string | null | undefined): string {
  return incoming && /^[\w.-]{1,128}$/.test(incoming) ? incoming : crypto.randomUUID();
}
