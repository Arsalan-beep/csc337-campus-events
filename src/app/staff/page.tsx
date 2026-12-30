import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { StaffBoard } from "@/components/staff-board";
import { api } from "@/lib/api";
import { getAuth } from "@/lib/auth";
import { CORRELATION_HEADER } from "@/lib/correlation";
import type { Booking, Page, Resource } from "@/lib/types";

// SSR: private and always current, so never cached.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Manage" };

export default async function StaffPage() {
  // Second check. The middleware already refused non-staff users, but this is where the data
  // is read, so the page must stay safe even if the middleware is changed or bypassed.
  const auth = await getAuth();
  if (!auth) redirect("/login?callbackUrl=/staff");
  if (auth.role !== "staff") redirect("/forbidden");

  const correlationId = (await headers()).get(CORRELATION_HEADER) ?? undefined;
  const [{ data: bookings }, { data: events }] = await Promise.all([
    api<{ data: Booking[] }>("/bookings", { token: auth.accessToken, correlationId }),
    api<Page<Resource>>("/resources?limit=100", { correlationId }),
  ]);
  const waiting = bookings.filter((b) => b.status === "pending").length;

  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">Manage</h1>
      <p className="mt-2 text-muted" role="status">
        {waiting === 0
          ? "Nothing is waiting for confirmation."
          : `${waiting} ${waiting === 1 ? "reservation is" : "reservations are"} waiting for confirmation.`}
      </p>
      <StaffBoard bookings={bookings} events={events} />
    </>
  );
}
