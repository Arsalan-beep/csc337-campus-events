"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useCreateBooking, useResources } from "@/hooks/use-bookings";
import { bookingSchema } from "@/lib/booking-schema";
import { availabilityText, formatDate } from "@/lib/format";
import { SeatPicker } from "./seat-picker";

type FieldErrors = { resourceId?: string; seats?: string };

interface Props {
  /** The event that is chosen at first. */
  initialResourceId?: string;
  /** On an event's own page the event cannot be changed, so the list is left out. */
  fixed?: boolean;
}

export function BookingForm({ initialResourceId = "", fixed = false }: Props) {
  const resources = useResources();
  const createBooking = useCreateBooking();
  const [resourceId, setResourceId] = useState(initialResourceId);
  const [seats, setSeats] = useState("1");
  const [errors, setErrors] = useState<FieldErrors>({});

  const selected = resources.data?.find((r) => r.id === resourceId);
  const count = Number(seats) || 0;

  function chooseSeats(value: string) {
    setSeats(value);
    setErrors((e) => ({ ...e, seats: undefined }));
    if (!createBooking.isPending) createBooking.reset(); // the old message is about the old number
  }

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
      <h2 id="booking-form-title" className="text-2xl font-bold">
        {fixed ? "Reserve your seats" : "New reservation"}
      </h2>

      {createBooking.isError && (
        <div role="alert" className="alert animate-nudge">
          <p className="font-semibold">Your seats were not reserved</p>
          <p>{createBooking.error.message}</p>
        </div>
      )}
      {createBooking.isSuccess && (
        <p role="status" className="animate-rise rounded-lg bg-good-soft px-4 py-3 text-good">
          Reserved. Staff will confirm it soon.{" "}
          {fixed && (
            <Link href="/dashboard" className="font-semibold underline underline-offset-4">
              See my reservations
            </Link>
          )}
        </p>
      )}

      {!fixed && (
        <div>
          <label htmlFor="resourceId" className="label">
            Event
          </label>
          <select
            id="resourceId"
            value={selected ? resourceId : ""}
            onChange={(e) => {
              setResourceId(e.target.value);
              setErrors({});
              if (!createBooking.isPending) createBooking.reset();
            }}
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
              <span className="font-semibold text-bad">{errors.resourceId}</span>
            ) : resources.isError ? (
              <span className="text-bad">The events could not be loaded. Reload the page to try again.</span>
            ) : (
              selected &&
              `${formatDate(selected.startTime)}. ${availabilityText(selected.availableSeats, selected.totalSeats)}`
            )}
          </p>
        </div>
      )}

      {selected && (
        <SeatPicker
          total={selected.totalSeats}
          available={selected.availableSeats}
          value={count}
          onChange={(n) => chooseSeats(String(n))}
        />
      )}

      <div>
        <label htmlFor="seats" className="label">
          Seats
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="One seat less"
            className="btn btn-quiet w-12 text-xl"
            disabled={count <= 1}
            onClick={() => chooseSeats(String(count - 1))}
          >
            −
          </button>
          <input
            id="seats"
            type="number"
            inputMode="numeric"
            min={1}
            value={seats}
            onChange={(e) => chooseSeats(e.target.value)}
            aria-invalid={Boolean(errors.seats)}
            aria-describedby="seats-note"
            className="field text-center text-lg font-semibold tabular-nums"
          />
          <button
            type="button"
            aria-label="One seat more"
            className="btn btn-quiet w-12 text-xl"
            onClick={() => chooseSeats(String(count + 1))}
          >
            +
          </button>
        </div>
        <p id="seats-note" className="mt-1.5 text-sm font-semibold text-bad">
          {errors.seats}
        </p>
      </div>

      <button className="btn btn-primary text-lg" disabled={createBooking.isPending}>
        {createBooking.isPending ? "Reserving…" : count > 1 ? `Reserve ${count} seats` : "Reserve seat"}
      </button>
    </form>
  );
}
