import { revalidatePath } from "next/cache";
import { api } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { route } from "@/lib/route";
import type { Resource } from "@/lib/types";

type Params = { id: string };

export const PUT = route<Params>(async (req, { params, correlationId }) => {
  const { accessToken: token } = await requireRole("staff");
  const body = await req.json().catch(() => null);
  const path = `/resources/${encodeURIComponent(params.id)}`;
  const event = await api<Resource>(path, { method: "PUT", body, token, correlationId });
  revalidatePath(`/resources/${params.id}`);
  return Response.json(event);
});

export const DELETE = route<Params>(async (_req, { params, correlationId }) => {
  const { accessToken: token } = await requireRole("staff");
  await api(`/resources/${encodeURIComponent(params.id)}`, { method: "DELETE", token, correlationId });
  revalidatePath(`/resources/${params.id}`); // the page becomes a 404
  return new Response(null, { status: 204 });
});
