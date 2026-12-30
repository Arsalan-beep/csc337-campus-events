"use client";

import { useState, type FormEvent } from "react";
import { useCreateBooking, useResources } from "@/hooks/use-bookings";
import { bookingSchema } from "@/lib/booking-schema";
import { availabilityText, formatDate } from "@/lib/format";

type FieldErrors = { resourceId?: string; seats?: string };

export function BookingForm({ initialResourceId = "" }: { initialResourceId?: string }) {
  const resources = useResources();
  const createBooking = useCreateBooking();
  const [resourceId, setResourceId] = useState(initialResourceId);
  const [seats, setSeats] = useState("1");
  const [errors, setErrors] = useState<FieldErrors>({});

  const selected = resources.data?.find((r) => r.id === resourceId);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = bookingSchema.safeParse({
      resourceId: selected ? resourceId : "",
      seats: seats.trim() === "" ? undefined : Number(seats),
    });
    if (!result.success) {
      const issue = (field: string) => result.error.issues.find((i) => i.path[0] === field)?.message;
      createBooking.reset();
      return setErrors({ resourceId: issue("resourceId"), seats: issue("seats") });
    }
    setErrors({});
    // "More seats than available" is left to the API: only it knows the real number (409).
    createBooking.mutate(result.data, { onSuccess: () => setSeats("1") });
  }

  return (
    <form onSubmit={onSubmit} noValidate aria-labelledby="booking-form-title" className="panel grid gap-5">
      <h2 id="booking-form-title" className="text-xl font-semibold">
        New reservation
      </h2>

      {createBooking.isError && (
        <div role="alert" className="alert">
          <p className="font-semibold">Your seats were not reserved</p>
          <p>{createBooking.error.message}</p>
        </div>
      )}
      {createBooking.isSuccess && (
        <p role="status" className="rounded-md border-l-4 border-green-700 bg-green-50 px-4 py-3 text-green-900">
          Reserved. Staff will confirm it soon.
        </p>
      )}

      <div>
        <label htmlFor="resourceId" className="mb-1.5 block font-semibold">
          Event
        </label>
        <select
          id="resourceId"
          value={selected ? resourceId : ""}
          onChange={(e) => setResourceId(e.target.value)}
          disabled={resources.isPending}
          aria-invalid={Boolean(errors.resourceId)}
          aria-describedby="resourceId-note"
          className="field"
        >
          <option value="">{resources.isPending ? "Loading events…" : "Choose an event"}</option>
          {resources.data?.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <p id="resourceId-note" className="mt-1.5 text-sm text-muted">
          {errors.resourceId ? (
            <span className="font-semibold text-red-800">{errors.resourceId}</span>
          ) : resources.isError ? (
            <span className="text-red-800">The events could not be loaded. Reload the page to try again.</span>
          ) : (
            selected && `${formatDate(selected.startTime)}, ${availabilityText(selected.availableSeats, selected.totalSeats)}`
          )}
        </p>
      </div>

      <div>
        <label htmlFor="seats" className="mb-1.5 block font-semibold">
          Seats
        </label>
        <input
          id="seats"
          type="number"
          inputMode="numeric"
          min={1}
          value={seats}
          onChange={(e) => setSeats(e.target.value)}
          aria-invalid={Boolean(errors.seats)}
          aria-describedby="seats-note"
          className="field"
        />
        <p id="seats-note" className="mt-1.5 text-sm font-semibold text-red-800">
          {errors.seats}
        </p>
      </div>

      <button className="btn btn-primary" disabled={createBooking.isPending}>
        {createBooking.isPending ? "Reserving…" : "Reserve seats"}
      </button>
    </form>
  );
}
