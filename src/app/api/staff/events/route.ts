import { revalidatePath } from "next/cache";
import { api } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { route } from "@/lib/route";
import type { Resource } from "@/lib/types";

/** Creates an event. The role is checked here, and the API checks the role and the fields again. */
export const POST = route(async (req, { correlationId }) => {
  const { accessToken: token } = await requireRole("staff");
  const body = await req.json().catch(() => null);
  const event = await api<Resource>("/resources", { method: "POST", body, token, correlationId });
  revalidatePath(`/resources/${event.id}`);
  return Response.json(event, { status: 201 });
});
