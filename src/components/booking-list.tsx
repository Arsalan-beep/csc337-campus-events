"use client";

import Link from "next/link";
import { OPTIMISTIC_PREFIX, useCancelBooking, useMyBookings } from "@/hooks/use-bookings";
import { formatDate, formatTimeRange } from "@/lib/format";
import { StatusBadge } from "./status-badge";

export function BookingList() {
  const { data: bookings, isPending, isError, error, refetch } = useMyBookings();
  const cancel = useCancelBooking();

  if (isPending) {
    return (
      <div role="status" aria-label="Loading your reservations" className="grid gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-lg bg-line motion-reduce:animate-none" />
        ))}
      </div>
    );
  }
  if (isError) {
    return (
      <div role="alert" className="alert">
        <p className="font-semibold">Your reservations could not be loaded</p>
        <p>{error.message}</p>
        <button type="button" onClick={() => refetch()} className="btn btn-quiet mt-3">
          Try again
        </button>
      </div>
    );
  }
  if (bookings.length === 0) {
    return (
      <div className="panel">
        <p className="font-semibold">You have no reservations yet.</p>
        <p className="mt-1 text-muted">Choose an event in the form to reserve your first seat.</p>
      </div>
    );
  }

  return (
    <>
      {cancel.isError && (
        <p role="alert" className="alert mb-3">
          {cancel.error.message}
        </p>
      )}
      <ul aria-label="My reservations" className="grid gap-3">
        {bookings.map((booking) => {
          const saving = booking.id.startsWith(OPTIMISTIC_PREFIX);
          const canCancel = !saving && (booking.status === "pending" || booking.status === "confirmed");
          return (
            <li
              key={booking.id}
              data-booking-id={booking.id}
              className={`rounded-lg border border-line bg-white p-4 ${saving ? "opacity-60" : ""}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <Link href={`/resources/${booking.resourceId}`} className="font-semibold hover:underline">
                  {booking.resource.name}
                </Link>
                {saving ? <span className="text-sm text-muted">Saving…</span> : <StatusBadge status={booking.status} />}
              </div>
              <div className="mt-1 flex flex-wrap items-end justify-between gap-2">
                <p className="text-sm text-muted">
                  {formatDate(booking.resource.startTime)},{" "}
                  {formatTimeRange(booking.resource.startTime, booking.resource.endTime)}
                  <br />
                  {booking.resource.location}, {booking.seats} {booking.seats === 1 ? "seat" : "seats"}
                </p>
                {canCancel && (
                  <button
                    type="button"
                    onClick={() => cancel.mutate(booking.id)}
                    disabled={cancel.isPending}
                    aria-label={`Cancel reservation for ${booking.resource.name}`}
                    className="min-h-11 px-2 text-sm font-semibold text-red-800 underline underline-offset-4 disabled:opacity-55"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
