import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <section className="max-w-xl">
      <p className="font-display text-7xl font-bold text-brand">404</p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight">We could not find that</h1>
      <p className="mt-3 text-muted">The event may have been removed, or the link is not complete.</p>
      <Link href="/resources" className="btn btn-primary mt-6">
        Browse events
      </Link>
    </section>
  );
}
