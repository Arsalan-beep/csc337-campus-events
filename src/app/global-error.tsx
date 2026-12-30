"use client";

import { Footer } from "@/components/footer";
import "./globals.css";

/** Last resort: replaces the whole layout, so it brings its own footer. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col">
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-10">
          <h1 className="text-3xl font-bold">Something went wrong</h1>
          <button type="button" onClick={reset} className="btn btn-primary mt-6">
            Try again
          </button>
        </main>
        <Footer />
      </body>
    </html>
  );
}
