import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { ResourceBrowser } from "@/components/resource-browser";
import { ResourceCard } from "@/components/resource-card";
import { api } from "@/lib/api";
import { CORRELATION_HEADER } from "@/lib/correlation";
import { parseResourceQuery, resourcesUrl } from "@/lib/resource-query";
import type { Page, Resource } from "@/lib/types";

// SSR: rendered for every request and never cached. The result depends on the URL,
// and the seats left must be correct at the moment of browsing.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Events" };

const PAGE_SIZE = 6;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ResourcesPage({ searchParams }: Props) {
  const query = parseResourceQuery(await searchParams);
  const { q, category, free, sort, page } = query;

  const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE), q });
  if (category) params.set("category", category);
  if (free) params.set("available", "true");
  if (sort === "seats") params.set("sort", "seats");
  const correlationId = (await headers()).get(CORRELATION_HEADER) ?? undefined;
  const { data: events, meta } = await api<Page<Resource>>(`/resources?${params}`, { correlationId });

  const filtered = Boolean(q || category || free);
  const pageUrl = (target: number) => resourcesUrl({ ...query, page: target });

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">Events</h1>
      <ResourceBrowser query={query}>
        <p className="mt-6 text-muted" role="status">
          {meta.total} {meta.total === 1 ? "event" : "events"}
          {q && <> matching &ldquo;{q}&rdquo;</>}
          {filtered && (
            <Link href="/resources" className="link ml-3">
              Clear filters
            </Link>
          )}
        </p>

        {events.length > 0 ? (
          <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event, i) => (
              <li key={event.id} className="animate-rise" style={{ animationDelay: `${i * 50}ms` }}>
                <ResourceCard resource={event} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="panel mt-4">
            <p className="font-semibold">{meta.total > 0 ? "This page does not exist." : "No events found."}</p>
            <p className="mt-1 text-muted">
              {meta.total > 0 ? (
                <Link href={pageUrl(1)} className="link">
                  Go to the first page
                </Link>
              ) : (
                "Try a shorter search word, or remove a filter."
              )}
            </p>
          </div>
        )}

        {meta.totalPages > 1 && events.length > 0 && (
          <nav aria-label="Pages" className="mt-8 flex flex-wrap items-center justify-center gap-2">
            {page > 1 && (
              <Link href={pageUrl(page - 1)} rel="prev" className="btn btn-quiet">
                Previous
              </Link>
            )}
            {Array.from({ length: meta.totalPages }, (_, i) => i + 1).map((n) => (
              <Link
                key={n}
                href={pageUrl(n)}
                aria-label={`Page ${n}`}
                aria-current={n === page ? "page" : undefined}
                className={`btn min-w-11 tabular-nums ${n === page ? "btn-primary" : "btn-quiet"}`}
              >
                {n}
              </Link>
            ))}
            {page < meta.totalPages && (
              <Link href={pageUrl(page + 1)} rel="next" className="btn btn-quiet">
                Next
              </Link>
            )}
          </nav>
        )}
      </ResourceBrowser>
    </>
  );
}
