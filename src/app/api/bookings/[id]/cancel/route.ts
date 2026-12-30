import { revalidatePath } from "next/cache";
import { api } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { route } from "@/lib/route";
import type { Booking } from "@/lib/types";

export const PATCH = route<{ id: string }>(async (_req, { params, correlationId }) => {
  const { accessToken: token } = await requireRole("student");
  const path = `/bookings/${encodeURIComponent(params.id)}/cancel`;
  const booking = await api<Booking>(path, { method: "PATCH", token, correlationId });
  revalidatePath(`/resources/${booking.resourceId}`);
  return Response.json(booking);
});
