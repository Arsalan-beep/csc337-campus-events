import Link from "next/link";
import { availabilityText, formatDay, formatMonth, formatTimeRange } from "@/lib/format";
import type { Resource } from "@/lib/types";

export function ResourceCard({ resource }: { resource: Resource }) {
  const { id, name, location, startTime, endTime, availableSeats, totalSeats } = resource;
  return (
    <article className="relative flex overflow-hidden rounded-lg border border-line bg-white hover:border-brand">
      <p className="flex w-20 shrink-0 flex-col items-center justify-center bg-ink text-white">
        <span className="text-2xl font-bold tabular-nums">{formatDay(startTime)}</span>
        <span className="text-sm">{formatMonth(startTime)}</span>
      </p>
      <div className="min-w-0 flex-1 p-4">
        <h2 className="text-lg font-semibold leading-snug">
          {/* the ::after makes the whole card clickable */}
          <Link href={`/resources/${id}`} className="after:absolute after:inset-0">
            {name}
          </Link>
        </h2>
        <p className="mt-1 text-sm text-muted">
          {location}, {formatTimeRange(startTime, endTime)}
        </p>
        <SeatBar available={availableSeats} total={totalSeats} />
      </div>
    </article>
  );
}

export function SeatBar({ available, total }: { available: number; total: number }) {
  const full = available === 0;
  return (
    <div className="mt-3">
      <p className={`text-sm font-semibold ${full ? "text-red-800" : "text-ink"}`}>{availabilityText(available, total)}</p>
      <div aria-hidden className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-marigold" style={{ width: `${((total - available) / total) * 100}%` }} />
      </div>
    </div>
  );
}
