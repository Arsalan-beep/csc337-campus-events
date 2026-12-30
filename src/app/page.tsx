import Link from "next/link";
import { Poster } from "@/components/poster";
import { UpNext } from "@/components/up-next";
import { CATEGORIES, categoryStyle } from "@/lib/categories";

// SSG: built once, the same for everyone. Only <UpNext> loads data, later and in the browser.
export const dynamic = "force-static";

const steps = [
  ["Find an event", "Search as you type, filter by category, and see how many seats are left."],
  ["Pick your seats", "Click or drag on the seat map to choose how many you need."],
  ["Follow your ticket", "It changes by itself when staff confirm it. Plans changed? Cancel with two clicks."],
];

export default function HomePage() {
  return (
    <>
      <section className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <h1 className="text-5xl font-extrabold tracking-tight sm:text-6xl">
            Your seat at the next campus event is waiting
          </h1>
          <p className="mt-5 max-w-lg text-lg text-muted">
            Seminars, workshops, competitions and more at CUI. Reserve in seconds, and nobody is promised a seat that is
            already taken.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/resources" className="btn btn-primary px-6 text-lg">
              Browse events
            </Link>
            <Link href="/dashboard" className="btn btn-quiet px-6 text-lg">
              My reservations
            </Link>
          </div>
        </div>

        <nav aria-label="Categories" className="grid grid-cols-2 gap-3">
          {CATEGORIES.map((category, i) => (
            <Link
              key={category}
              href={`/resources?category=${category}`}
              className={`group relative animate-rise overflow-hidden rounded-xl ${i === 0 ? "col-span-2 h-40" : "h-32"}`}
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <Poster
                seed={`cui ${category}`}
                category={category}
                className="absolute inset-0 size-full transition duration-500 group-hover:scale-110"
              />
              <span className="absolute bottom-3 left-3 rounded-lg bg-white px-3 py-1 font-display font-bold text-[#1b1f3b]">
                {categoryStyle[category].label}
              </span>
            </Link>
          ))}
        </nav>
      </section>

      <section className="mt-20">
        <h2 className="mb-5 text-3xl font-bold">Up next</h2>
        <UpNext />
      </section>

      <section className="mt-20">
        <h2 className="text-3xl font-bold">How it works</h2>
        <ol className="mt-6 grid gap-8 sm:grid-cols-3">
          {steps.map(([title, text], i) => (
            <li key={title} className="border-t-4 border-marigold pt-4">
              <h3 className="font-display text-xl font-bold">
                {i + 1}. {title}
              </h3>
              <p className="mt-1 text-muted">{text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-10 text-muted">
          Working at the university?{" "}
          <Link href="/staff" className="link">
            Manage events and reservations
          </Link>
        </p>
      </section>
    </>
  );
}
