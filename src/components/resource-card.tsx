import Link from "next/link";
import { categoryStyle } from "@/lib/categories";
import { availabilityText, formatDay, formatMonth, formatTimeRange, isAlmostFull } from "@/lib/format";
import type { Resource } from "@/lib/types";
import { Poster } from "./poster";

export function ResourceCard({ resource }: { resource: Resource }) {
  const { id, name, category, location, startTime, endTime, availableSeats, totalSeats } = resource;
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-ink/10">
      <div className="relative overflow-hidden">
        <Poster
          seed={name}
          category={category}
          className="h-36 w-full transition duration-500 group-hover:scale-110"
        />
        <p className="absolute bottom-3 left-3 rounded-lg bg-white px-3 py-1 text-center leading-tight text-[#1b1f3b]">
          <span className="block font-display text-xl font-bold tabular-nums">{formatDay(startTime)}</span>
          <span className="block text-xs font-semibold">{formatMonth(startTime)}</span>
        </p>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h2 className="text-lg font-bold leading-snug">
          {/* the ::after makes the whole card clickable */}
          <Link href={`/resources/${id}`} className="after:absolute after:inset-0">
            {name}
          </Link>
        </h2>
        <p className="mt-1 text-sm text-muted">
          {location}, {formatTimeRange(startTime, endTime)}
        </p>
        <p className="mt-1 text-sm text-muted">{categoryStyle[category].label}</p>
        <div className="mt-auto">
          <SeatBar available={availableSeats} total={totalSeats} />
        </div>
      </div>
    </article>
  );
}

export function SeatBar({ available, total }: { available: number; total: number }) {
  return (
    <div className="mt-3">
      <p className={`text-sm font-semibold ${isAlmostFull(available, total) ? "text-bad" : "text-ink"}`}>{availabilityText(available, total)}</p>
      <div aria-hidden className="mt-1.5 h-2 overflow-hidden rounded-full bg-seat-free">
        <div
          className="h-full rounded-full bg-marigold transition-[width] duration-500"
          style={{ width: `${((total - available) / total) * 100}%` }}
        />
      </div>
    </div>
  );
}
