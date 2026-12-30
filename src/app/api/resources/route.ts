import { api } from "@/lib/api";
import { route } from "@/lib/route";
import type { Page, Resource } from "@/lib/types";

export const dynamic = "force-dynamic";

/** The events for the booking form's list. */
export const GET = route(async (_req, { correlationId }) =>
  Response.json(await api<Page<Resource>>("/resources?limit=100", { correlationId })),
);
