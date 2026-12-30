import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { SeatBar } from "@/components/resource-card";
import { api, ApiError } from "@/lib/api";
import { formatDate, formatTimeRange } from "@/lib/format";
import type { Page, Resource } from "@/lib/types";

// ISR: a static page that is rebuilt in the background at most once a minute.
// Making, cancelling or managing a reservation also refreshes it at once (revalidatePath).
export const revalidate = 60;

type Props = { params: Promise<{ id: string }> };

/** Prebuild the known events. If the API is not running during the build, pages are built on first visit. */
export async function generateStaticParams() {
  try {
    const { data } = await api<Page<Resource>>("/resources?limit=100");
    return data.map(({ id }) => ({ id }));
  } catch {
    return [];
  }
}

// cache(): generateMetadata and the page share one request.
const getEvent = cache(async (id: string) => {
  try {
    return await api<Resource>(`/resources/${encodeURIComponent(id)}`, { revalidate });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err; // API down: Next.js keeps serving the last good version of the page
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEvent((await params).id);
  return { title: event?.name ?? "Event not found" };
}

export default async function ResourcePage({ params }: Props) {
  const event = await getEvent((await params).id);
  if (!event) notFound();

  return (
    <article>
      <Link href="/resources" className="text-brand underline underline-offset-4">
        All events
      </Link>
      <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl">{event.name}</h1>

      <div className="mt-8 grid items-start gap-8 md:grid-cols-[1fr_20rem]">
        <div>
          <p className="max-w-prose text-lg">{event.description}</p>
          <dl className="mt-8 grid max-w-prose grid-cols-[6rem_1fr] gap-y-3">
            <dt className="text-muted">Date</dt>
            <dd>{formatDate(event.startTime)}</dd>
            <dt className="text-muted">Time</dt>
            <dd>{formatTimeRange(event.startTime, event.endTime)}</dd>
            <dt className="text-muted">Place</dt>
            <dd>{event.location}</dd>
          </dl>
        </div>
        <aside className="panel">
          <h2 className="text-lg font-semibold">Seats</h2>
          <SeatBar available={event.availableSeats} total={event.totalSeats} />
          {event.availableSeats > 0 ? (
            <Link href={`/dashboard?resourceId=${event.id}`} className="btn btn-primary mt-5 w-full">
              Reserve seats
            </Link>
          ) : (
            <p className="mt-4 text-muted">Seats come back when somebody cancels, so check again later.</p>
          )}
        </aside>
      </div>
    </article>
  );
}
