import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Staff only" };

export default function ForbiddenPage() {
  return (
    <section className="max-w-xl">
      <h1 className="text-3xl font-bold tracking-tight">This page is for staff</h1>
      <p className="mt-3 text-muted">Only staff accounts can manage other people&apos;s reservations. Your own are in your list.</p>
      <Link href="/dashboard" className="btn btn-primary mt-6">
        My reservations
      </Link>
    </section>
  );
}
