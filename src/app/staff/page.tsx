import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { StaffActions } from "@/components/staff-actions";
import { StatusBadge } from "@/components/status-badge";
import { api } from "@/lib/api";
import { getAuth } from "@/lib/auth";
import { CORRELATION_HEADER } from "@/lib/correlation";
import { formatDate } from "@/lib/format";
import type { Booking } from "@/lib/types";

// SSR: private and always current, so never cached.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Manage reservations" };

export default async function StaffPage() {
  // Second check. The middleware already refused non-staff users, but this is where the data
  // is read, so the page must stay safe even if the middleware is changed or bypassed.
  const auth = await getAuth();
  if (!auth) redirect("/login?callbackUrl=/staff");
  if (auth.role !== "staff") redirect("/forbidden");

  const { data: bookings } = await api<{ data: Booking[] }>("/bookings", {
    token: auth.accessToken,
    correlationId: (await headers()).get(CORRELATION_HEADER) ?? undefined,
  });
  const waiting = bookings.filter((b) => b.status === "pending").length;

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Manage reservations</h1>
      <p className="mt-2 text-muted">
        {waiting === 0 ? "Nothing is waiting for confirmation." : `${waiting} waiting for confirmation.`}
      </p>

      {bookings.length === 0 ? (
        <p className="panel mt-6">No student has made a reservation yet.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full min-w-3xl text-left">
            <thead className="border-b border-line text-sm text-muted">
              <tr>
                {["Student", "Event", "Date", "Seats", "Status", "Change status"].map((title) => (
                  <th key={title} scope="col" className="px-4 py-3 font-semibold">
                    {title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">{b.student?.name}</td>
                  <td className="px-4 py-3 font-semibold">{b.resource.name}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(b.resource.startTime)}</td>
                  <td className="px-4 py-3 tabular-nums">{b.seats}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-2">
                    <StaffActions bookingId={b.id} status={b.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
