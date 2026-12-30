import { z } from "zod";

/** Used by the form (inline messages) and again by the Route Handler. */
export const bookingSchema = z.object({
  resourceId: z.string("Choose an event").min(1, "Choose an event"),
  seats: z
    .number("Enter the number of seats")
    .int("Seats must be a whole number")
    .min(1, "Reserve at least 1 seat"),
});

export type BookingInput = z.infer<typeof bookingSchema>;
