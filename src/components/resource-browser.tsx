"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { CATEGORIES, categoryStyle } from "@/lib/categories";
import { resourcesUrl, type ResourceQuery } from "@/lib/resource-query";

/**
 * Search and filters. Every change goes into the URL, and the server renders the new list
 * (`children`). While it does, the old list stays visible but dimmed.
 */
export function ResourceBrowser({ query, children }: { query: ResourceQuery; children: ReactNode }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [text, setText] = useState(query.q);
  const sentText = useRef(query.q);

  function show(change: Partial<ResourceQuery>) {
    const next = { ...query, q: text.trim(), ...change, page: 1 };
    sentText.current = next.q;
    startTransition(() => router.replace(resourcesUrl(next), { scroll: false }));
  }

  // Search while typing, once the user pauses for a moment.
  useEffect(() => {
    if (text.trim() === sentText.current) return;
    const timer = setTimeout(() => show({}), 300);
    return () => clearTimeout(timer);
  });

  // The search changed elsewhere (back button, "Clear filters"): follow it.
  useEffect(() => {
    if (query.q === sentText.current) return;
    sentText.current = query.q;
    setText(query.q);
  }, [query.q]);

  return (
    <>
      {/* Also a normal GET form, so search works before (or without) JavaScript. */}
      <form
        action="/resources"
        role="search"
        className="mt-6"
        onSubmit={(event) => {
          event.preventDefault();
          show({});
        }}
      >
        <label htmlFor="q" className="sr-only">
          Search events
        </label>
        <input
          id="q"
          name="q"
          type="search"
          autoComplete="off"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Search by name, place or topic"
          className="field min-h-13 text-lg"
        />
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
          <button type="button" className="chip" aria-pressed={!query.category} onClick={() => show({ category: "" })}>
            All
          </button>
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              className="chip gap-2"
              aria-pressed={query.category === category}
              onClick={() => show({ category })}
            >
              <span
                aria-hidden
                className="size-2.5 rounded-full"
                style={{ background: categoryStyle[category].colors[0] }}
              />
              {categoryStyle[category].label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 sm:ml-auto">
          <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={query.free}
              onChange={(event) => show({ free: event.target.checked })}
              className="size-4.5 accent-brand"
            />
            Hide full events
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold">
            Sort by
            <select
              value={query.sort}
              onChange={(event) => show({ sort: event.target.value as ResourceQuery["sort"] })}
              className="field min-h-10 w-auto py-1"
            >
              <option value="date">Date</option>
              <option value="seats">Most seats left</option>
            </select>
          </label>
        </div>
      </div>

      <div aria-busy={pending} className={`transition-opacity duration-200 ${pending ? "opacity-45" : ""}`}>
        {children}
      </div>
    </>
  );
}
