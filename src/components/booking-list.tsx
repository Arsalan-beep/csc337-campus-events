"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { OPTIMISTIC_PREFIX, useCancelBooking, useMyBookings } from "@/hooks/use-bookings";
import { formatDate, formatTimeRange } from "@/lib/format";
import type { Booking, BookingStatus } from "@/lib/types";
import { ConfirmButton } from "./confirm-button";
import { Countdown } from "./countdown";
import { Poster } from "./poster";
import { StatusBadge } from "./status-badge";

const isActive = (b: Booking) => b.status === "pending" || b.status === "confirmed";
const FILTERS = {
  Active: isActive,
  Past: (b: Booking) => !isActive(b),
  All: () => true,
};
type Filter = keyof typeof FILTERS;

/** Tells the student when staff changed a reservation while the page was open. */
function useStatusNews(bookings: Booking[] | undefined, ownCancelId: string | undefined) {
  const known = useRef(new Map<string, BookingStatus>());
  useEffect(() => {
    for (const { id, status, resource } of bookings ?? []) {
      const before = known.current.get(id);
      if (before && before !== status) {
        if (status === "cancelled" && id !== ownCancelId) toast.error(`${resource.name} was cancelled by staff`);
        if (status === "confirmed") toast.success(`${resource.name} is confirmed. See you there!`);
        if (status === "completed") toast(`${resource.name} is completed`);
      }
      known.current.set(id, status);
    }
  }, [bookings, ownCancelId]);
}

export function BookingList() {
  const { data: bookings, isPending, isError, error, refetch } = useMyBookings();
  const cancel = useCancelBooking();
  const [filter, setFilter] = useState<Filter>("Active");
  useStatusNews(bookings, cancel.variables?.id);

  if (isPending) {
    return (
      <div role="status" aria-label="Loading your reservations" className="grid gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-36 animate-pulse rounded-xl bg-line" />
        ))}
      </div>
    );
  }
  if (isError && !bookings) {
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

  const shown = bookings.filter(FILTERS[filter]);
  const onCancel = (booking: Booking) =>
    cancel.mutate(booking, {
      onSuccess: () => toast.success(`${booking.resource.name} is cancelled`),
      onError: (e) => toast.error(e.message),
    });

  return (
    <>
      <div role="group" aria-label="Show" className="mb-4 flex flex-wrap gap-2">
        {(Object.keys(FILTERS) as Filter[]).map((name) => (
          <button key={name} type="button" className="chip" aria-pressed={filter === name} onClick={() => setFilter(name)}>
            {name} ({bookings.filter(FILTERS[name]).length})
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="panel text-muted">Nothing here.</p>
      ) : (
        <ul aria-label="My reservations" className="grid gap-4">
          {shown.map((booking) => (
            <Ticket key={booking.id} booking={booking} onCancel={() => onCancel(booking)} />
          ))}
        </ul>
      )}
    </>
  );
}

function Ticket({ booking, onCancel }: { booking: Booking; onCancel: () => void }) {
  const { id, resource, resourceId, seats, status } = booking;
  const saving = id.startsWith(OPTIMISTIC_PREFIX);
  return (
    <li
      data-booking-id={id}
      className={`flex animate-rise overflow-hidden rounded-xl border border-line bg-surface transition-opacity ${saving || status === "cancelled" ? "opacity-65" : ""}`}
    >
      <div className="relative w-20 shrink-0 border-r-2 border-dashed border-line sm:w-32">
        <Poster seed={resource.name} category={resource.category} className="absolute inset-0 size-full" />
      </div>
      <div className="min-w-0 flex-1 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <Link href={`/resources/${resourceId}`} className="font-display text-xl font-bold hover:underline">
            {resource.name}
          </Link>
          {saving ? <span className="text-sm text-muted">Saving…</span> : <StatusBadge status={status} />}
        </div>
        <p className="mt-1 text-muted">
          {formatDate(resource.startTime)}, {formatTimeRange(resource.startTime, resource.endTime)}
          <br />
          {resource.location}, {seats} {seats === 1 ? "seat" : "seats"}
        </p>
        {status !== "cancelled" && <Progress status={status} />}
        {isActive(booking) && !saving && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <Countdown to={resource.startTime} className="text-sm font-semibold" />
            <ConfirmButton
              className="min-h-11 text-sm font-semibold text-bad underline underline-offset-4"
              label={`Cancel reservation for ${resource.name}`}
              title="Cancel this reservation?"
              text={`Your ${seats === 1 ? "seat" : `${seats} seats`} for ${resource.name} will be free for others.`}
              confirmLabel="Cancel reservation"
              onConfirm={onCancel}
            >
              Cancel
            </ConfirmButton>
          </div>
        )}
      </div>
    </li>
  );
}

const STEPS = ["pending", "confirmed", "completed"] as const;

function Progress({ status }: { status: (typeof STEPS)[number] }) {
  const reached = STEPS.indexOf(status);
  return (
    // The badge already says the status in words, so this picture is decoration.
    <div aria-hidden className="mt-3 flex max-w-60 gap-1.5">
      {STEPS.map((step, i) => (
        <span
          key={step}
          className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i <= reached ? "bg-marigold" : "bg-seat-free"}`}
        />
      ))}
    </div>
  );
}
