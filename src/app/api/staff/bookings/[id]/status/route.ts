import { revalidatePath } from "next/cache";
import { api } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { route } from "@/lib/route";
import type { Booking } from "@/lib/types";

/** Staff only. The role is checked here, not only in the middleware (which does not guard /api). */
export const PATCH = route<{ id: string }>(async (req, { params, correlationId }) => {
  const { accessToken: token } = await requireRole("staff");
  const body = await req.json().catch(() => null);
  const booking = await api<Booking>(`/bookings/${encodeURIComponent(params.id)}/status`, {
    method: "PATCH",
    body: { status: body?.status },
    token,
    correlationId,
  });
  revalidatePath(`/resources/${booking.resourceId}`);
  return Response.json(booking);
});
