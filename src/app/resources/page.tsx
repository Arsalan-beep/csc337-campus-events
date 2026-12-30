import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { ResourceCard } from "@/components/resource-card";
import { api } from "@/lib/api";
import { CORRELATION_HEADER } from "@/lib/correlation";
import type { Page, Resource } from "@/lib/types";

// SSR: rendered for every request and never cached. Search results depend on the URL,
// and the seats left must be correct at the moment of browsing.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Events" };

const PAGE_SIZE = 6;
type SearchParams = Record<"q" | "page", string | string[] | undefined>;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

function listUrl(q: string, page: number) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/resources?${query}` : "/resources";
}

export default async function ResourcesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const q = first(params.q).trim();
  const requested = Number(first(params.page));
  const page = Number.isInteger(requested) && requested > 0 ? requested : 1;

  const query = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE), q });
  const correlationId = (await headers()).get(CORRELATION_HEADER) ?? undefined;
  const { data: events, meta } = await api<Page<Resource>>(`/resources?${query}`, { correlationId });

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Events</h1>

      {/* A plain GET form: search works without any JavaScript and the result can be shared as a link. */}
      <form action="/resources" role="search" className="mt-6 flex max-w-xl gap-3">
        <label htmlFor="q" className="sr-only">
          Search events
        </label>
        <input id="q" name="q" type="search" key={q} defaultValue={q} placeholder="Name, place or topic" className="field" />
        <button className="btn btn-primary">Search</button>
      </form>

      <p className="mt-5 text-muted" role="status">
        {meta.total} {meta.total === 1 ? "event" : "events"}
        {q && <> matching &ldquo;{q}&rdquo;</>}
        {q && (
          <Link href="/resources" className="ml-3 font-semibold text-brand underline underline-offset-4">
            Clear search
          </Link>
        )}
      </p>

      {events.length > 0 ? (
        <ul className="mt-4 grid gap-4 md:grid-cols-2">
          {events.map((event) => (
            <li key={event.id} className="grid">
              <ResourceCard resource={event} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="panel mt-4">
          <p className="font-semibold">{meta.total > 0 ? "This page does not exist." : "No events found."}</p>
          <p className="mt-1 text-muted">
            {meta.total > 0 ? (
              <Link href={listUrl(q, 1)} className="text-brand underline underline-offset-4">
                Go to the first page
              </Link>
            ) : (
              "Try a shorter or different search word."
            )}
          </p>
        </div>
      )}

      {meta.totalPages > 1 && events.length > 0 && (
        <nav aria-label="Pages" className="mt-8 flex items-center justify-between gap-4">
          {page > 1 ? (
            <Link href={listUrl(q, page - 1)} rel="prev" className="btn btn-quiet">
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted">
            Page {page} of {meta.totalPages}
          </span>
          {page < meta.totalPages ? (
            <Link href={listUrl(q, page + 1)} rel="next" className="btn btn-quiet">
              Next
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}
