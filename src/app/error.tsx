"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="max-w-xl">
      <h1 className="text-3xl font-bold tracking-tight">This page could not be loaded</h1>
      <p className="mt-3 text-muted">The booking service is not answering at the moment. Your reservations are safe.</p>
      <button type="button" onClick={reset} className="btn btn-primary mt-6">
        Try again
      </button>
    </section>
  );
}
