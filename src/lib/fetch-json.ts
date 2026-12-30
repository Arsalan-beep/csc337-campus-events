/** A failed request from the browser. `message` comes from the server and can be shown. */
export class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Browser-side fetch to our own Route Handlers. */
export async function fetchJson<T>(url: string, init?: { method: string; body?: unknown }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: init?.method,
      headers: init?.body === undefined ? undefined : { "content-type": "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new RequestError(0, "No connection. Check your internet and try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new RequestError(res.status, data?.message ?? "Something went wrong. Please try again.");
  return data as T;
}
