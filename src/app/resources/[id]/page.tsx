import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Countdown } from "@/components/countdown";
import { EventBooking, LiveSeats } from "@/components/event-booking";
import { Poster } from "@/components/poster";
import { ShareButton } from "@/components/share-button";
import { api, ApiError } from "@/lib/api";
import { calendarLink } from "@/lib/calendar";
import { categoryStyle } from "@/lib/categories";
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
      <Link href="/resources" className="link">
        All events
      </Link>
      <div className="mt-4 grid items-start gap-8 lg:grid-cols-[1fr_24rem]">
        <div>
          <Poster seed={event.name} category={event.category} className="h-48 w-full rounded-xl sm:h-72" />
          <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-5xl">{event.name}</h1>
          <p className="mt-3 text-lg font-semibold text-muted">
            <Countdown to={event.startTime} />
          </p>
          <p className="mt-5 max-w-prose text-lg">{event.description}</p>
          <dl className="mt-8 grid max-w-prose grid-cols-[6rem_1fr] gap-y-3">
            <dt className="text-muted">Date</dt>
            <dd className="font-semibold">{formatDate(event.startTime)}</dd>
            <dt className="text-muted">Time</dt>
            <dd className="font-semibold">{formatTimeRange(event.startTime, event.endTime)}</dd>
            <dt className="text-muted">Place</dt>
            <dd className="font-semibold">{event.location}</dd>
            <dt className="text-muted">Category</dt>
            <dd>
              <Link href={`/resources?category=${event.category}`} className="link">
                {categoryStyle[event.category].label}
              </Link>
            </dd>
          </dl>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={calendarLink(event)} download={`${event.id}.ics`} className="btn btn-quiet">
              Add to calendar
            </a>
            <ShareButton title={event.name} />
          </div>
        </div>
        <aside className="grid gap-4 lg:sticky lg:top-20">
          <div className="panel pt-2 sm:pt-3">
            <LiveSeats resource={event} />
          </div>
          <EventBooking resourceId={event.id} />
        </aside>
      </div>
    </article>
  );
}
