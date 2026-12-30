"use client";

import Link from "next/link";
import { useSession } from "next-auth/react";
import { useResources } from "@/hooks/use-bookings";
import type { Resource } from "@/lib/types";
import { BookingForm } from "./booking-form";
import { SeatBar } from "./resource-card";

/** The seats left: first the number built into the ISR page, then the live one. */
export function LiveSeats({ resource }: { resource: Resource }) {
  const { data } = useResources();
  const { availableSeats, totalSeats } = data?.find((r) => r.id === resource.id) ?? resource;
  return <SeatBar available={availableSeats} total={totalSeats} />;
}

/** The page is the same for everyone (ISR), so who is looking is decided here, in the browser. */
export function EventBooking({ resourceId }: { resourceId: string }) {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return <div role="status" aria-label="Loading" className="h-72 animate-pulse rounded-xl bg-line" />;
  }
  if (session?.user.role === "student") return <BookingForm fixed initialResourceId={resourceId} />;
  return (
    <div className="panel">
      <h2 className="text-2xl font-bold">Reserve your seats</h2>
      {session ? (
        <>
          <p className="mt-2 text-muted">You are logged in as staff. Only students can reserve seats.</p>
          <Link href="/staff" className="btn btn-primary mt-5 w-full">
            Manage reservations
          </Link>
        </>
      ) : (
        <>
          <p className="mt-2 text-muted">Log in with your student account to choose your seats.</p>
          <Link href={`/login?callbackUrl=/resources/${resourceId}`} className="btn btn-primary mt-5 w-full">
            Log in to reserve
          </Link>
        </>
      )}
    </div>
  );
}
