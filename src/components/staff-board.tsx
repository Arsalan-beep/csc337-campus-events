"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { fetchJson } from "@/lib/fetch-json";
import { formatDate } from "@/lib/format";
import type { Booking, BookingStatus, Resource } from "@/lib/types";
import { ConfirmButton } from "./confirm-button";
import { EventEditor } from "./event-editor";
import { Poster } from "./poster";
import { SeatBar } from "./resource-card";
import { StaffActions } from "./staff-actions";
import { StatusBadge } from "./status-badge";

const STATUSES = ["pending", "confirmed", "completed", "cancelled"] as const;

/** The server page reads and protects the data. This component only shows, filters and changes it. */
export function StaffBoard({ bookings, events }: { bookings: Booking[]; events: Resource[] }) {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const [tab, setTab] = useState<"reservations" | "events">("reservations");
  const reload = () => startTransition(() => router.refresh()); // renders the server page again

  // New reservations appear without reloading, while the tab is visible.
  useEffect(() => {
    const timer = setInterval(() => document.visibilityState === "visible" && router.refresh(), 30_000);
    return () => clearInterval(timer);
  }, [router]);

  return (
    <div aria-busy={refreshing}>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Show" className="flex gap-2">
          <button
            type="button"
            className="chip"
            aria-pressed={tab === "reservations"}
            onClick={() => setTab("reservations")}
          >
            Reservations ({bookings.length})
          </button>
          <button type="button" className="chip" aria-pressed={tab === "events"} onClick={() => setTab("events")}>
            Events ({events.length})
          </button>
        </div>
        <EventEditor className="btn btn-primary" onSaved={reload}>
          New event
        </EventEditor>
      </div>
      {tab === "reservations" ? (
        <Reservations bookings={bookings} onChanged={reload} />
      ) : (
        <Events events={events} onChanged={reload} />
      )}
    </div>
  );
}

function Reservations({ bookings, onChanged }: { bookings: Booking[]; onChanged: () => void }) {
  const [status, setStatus] = useState<BookingStatus | "">("");
  const [text, setText] = useState("");
  const words = text.trim().toLowerCase();
  const shown = bookings.filter(
    (b) =>
      (!status || b.status === status) &&
      (!words || `${b.student?.name} ${b.student?.username} ${b.resource.name}`.toLowerCase().includes(words)),
  );

  if (bookings.length === 0) return <p className="panel mt-5">No student has made a reservation yet.</p>;
  return (
    <>
      <div className="mt-5 flex flex-wrap gap-3">
        <input
          type="search"
          aria-label="Search reservations"
          placeholder="Student or event"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="field sm:w-72"
        />
        <select
          aria-label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as BookingStatus | "")}
          className="field w-auto"
        >
          <option value="">All statuses</option>
          {STATUSES.map((name) => (
            <option key={name} value={name}>
              {name} ({bookings.filter((b) => b.status === name).length})
            </option>
          ))}
        </select>
      </div>
      <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full min-w-3xl text-left">
          <thead className="border-b border-line text-sm text-muted">
            <tr>
              {["Student", "Event", "Date", "Seats", "Status", "Change status"].map((title) => (
                <th key={title} scope="col" className="px-4 py-3 font-semibold">
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((b) => (
              <tr key={b.id} className="border-b border-line transition-colors last:border-0 hover:bg-canvas">
                <td className="px-4 py-3">{b.student?.name}</td>
                <td className="px-4 py-3 font-semibold">{b.resource.name}</td>
                <td className="px-4 py-3 whitespace-nowrap">{formatDate(b.resource.startTime)}</td>
                <td className="px-4 py-3 tabular-nums">{b.seats}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={b.status} />
                </td>
                <td className="px-4 py-2">
                  <StaffActions booking={b} onChanged={onChanged} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <p className="p-6 text-muted">No reservation matches.</p>}
      </div>
    </>
  );
}

function Events({ events, onChanged }: { events: Resource[]; onChanged: () => void }) {
  const remove = useMutation({
    mutationFn: ({ id }: Resource) => fetchJson<null>(`/api/staff/events/${id}`, { method: "DELETE" }),
    onSuccess: (_data, { name }) => toast.success(`${name} is deleted`),
    onError: (error) => toast.error(error.message),
    onSettled: onChanged,
  });

  return (
    <ul aria-label="Events" className="mt-5 grid gap-4 md:grid-cols-2">
      {events.map((event) => (
        <li key={event.id} className="flex overflow-hidden rounded-xl border border-line bg-surface">
          <div className="relative w-20 shrink-0">
            <Poster seed={event.name} category={event.category} className="absolute inset-0 size-full" />
          </div>
          <div className="min-w-0 flex-1 p-4">
            <Link href={`/resources/${event.id}`} className="font-display text-lg font-bold hover:underline">
              {event.name}
            </Link>
            <p className="text-sm text-muted">
              {formatDate(event.startTime)}, {event.location}
            </p>
            <SeatBar available={event.availableSeats} total={event.totalSeats} />
            <div className="mt-3 flex gap-2">
              <EventEditor event={event} className="btn btn-quiet min-h-10 px-3 text-sm" onSaved={onChanged}>
                Edit
              </EventEditor>
              <ConfirmButton
                className="btn min-h-10 px-3 text-sm text-bad hover:bg-bad-soft"
                label={`Delete ${event.name}`}
                disabled={remove.isPending}
                title="Delete this event?"
                text={`${event.name} will disappear from the list. Events with reservations cannot be deleted.`}
                confirmLabel="Delete event"
                onConfirm={() => remove.mutate(event)}
              >
                Delete
              </ConfirmButton>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
