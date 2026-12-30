import { revalidatePath } from "next/cache";
import { api, ApiError } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { bookingSchema } from "@/lib/booking-schema";
import { route } from "@/lib/route";
import type { Booking } from "@/lib/types";

// These handlers sit between the browser and the API, so the access token stays on the server.

export const GET = route(async (_req, { correlationId }) => {
  const { accessToken: token } = await requireRole("student");
  return Response.json(await api<{ data: Booking[] }>("/bookings/mine", { token, correlationId }));
});

export const POST = route(async (req, { correlationId }) => {
  const { accessToken: token } = await requireRole("student");
  const input = bookingSchema.safeParse(await req.json().catch(() => null));
  if (!input.success) throw new ApiError(422, input.error.issues[0].message, "VALIDATION_ERROR");

  const booking = await api<Booking>("/bookings", { method: "POST", body: input.data, token, correlationId });
  revalidatePath(`/resources/${booking.resourceId}`); // the ISR page shows the seats left
  return Response.json(booking, { status: 201 });
});
