"use client";

import Link from "next/link";
import { useResources } from "@/hooks/use-bookings";
import { useNow } from "@/hooks/use-now";
import { formatDate } from "@/lib/format";
import { Countdown } from "./countdown";
import { Poster } from "./poster";
import { SeatBar } from "./resource-card";

/** The next three events with live seats. A Client Component, so the home page itself stays static. */
export function UpNext() {
  const { data, isPending, isError } = useResources();
  const now = useNow();

  if (isPending || now === null) {
    return (
      <div role="status" aria-label="Loading events" className="grid gap-5 lg:grid-cols-[3fr_2fr]">
        <div className="h-96 animate-pulse rounded-xl bg-line" />
        <div className="h-96 animate-pulse rounded-xl bg-line" />
      </div>
    );
  }
  const [first, ...others] = (data ?? []).filter((e) => new Date(e.startTime).getTime() > now).slice(0, 3);
  if (isError || !first) {
    return (
      <p className="panel text-muted">
        {isError ? "The next events cannot be shown right now." : "No events are planned at the moment."}
      </p>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
      <article className="group relative animate-rise overflow-hidden rounded-xl border border-line bg-surface">
        <Poster
          seed={first.name}
          category={first.category}
          className="h-56 w-full transition duration-500 group-hover:scale-105"
        />
        <div className="relative bg-surface p-5 sm:p-6">
          <Countdown to={first.startTime} className="font-semibold text-brand" />
          <h3 className="mt-1 font-display text-3xl font-bold">
            <Link href={`/resources/${first.id}`} className="after:absolute after:inset-0">
              {first.name}
            </Link>
          </h3>
          <p className="mt-1 text-muted">
            {formatDate(first.startTime)}, {first.location}
          </p>
          <SeatBar available={first.availableSeats} total={first.totalSeats} />
        </div>
      </article>
      <div className="grid gap-5">
        {others.map((event) => (
          <article
            key={event.id}
            className="group relative flex animate-rise overflow-hidden rounded-xl border border-line bg-surface"
          >
            <div className="relative w-28 shrink-0 overflow-hidden sm:w-36">
              <Poster
                seed={event.name}
                category={event.category}
                className="absolute inset-0 size-full transition duration-500 group-hover:scale-110"
              />
            </div>
            <div className="min-w-0 flex-1 self-center p-4">
              <h3 className="font-display text-xl font-bold leading-snug">
                <Link href={`/resources/${event.id}`} className="after:absolute after:inset-0">
                  {event.name}
                </Link>
              </h3>
              <p className="mt-1 text-sm text-muted">{formatDate(event.startTime)}</p>
              <SeatBar available={event.availableSeats} total={event.totalSeats} />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
