import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BookingForm } from "@/components/booking-form";
import { BookingList } from "@/components/booking-list";
import { getAuth } from "@/lib/auth";

// The page itself is a small dynamic Server Component (it reads the login cookie).
// The bookings are loaded in the browser by Client Components with TanStack Query.
export const metadata: Metadata = { title: "My reservations" };

type Props = { searchParams: Promise<{ resourceId?: string | string[] }> };

export default async function DashboardPage({ searchParams }: Props) {
  const auth = await getAuth();
  if (!auth) redirect("/login?callbackUrl=/dashboard");

  if (auth.role === "staff") {
    return (
      <section className="max-w-xl">
        <h1 className="text-4xl font-bold tracking-tight">My reservations</h1>
        <p className="mt-3 text-muted">Staff accounts do not reserve seats. You can manage the students&apos; reservations.</p>
        <Link href="/staff" className="btn btn-primary mt-6">
          Manage reservations
        </Link>
      </section>
    );
  }

  const { resourceId } = await searchParams;
  return (
    <>
      <h1 className="text-4xl font-bold tracking-tight">My reservations</h1>
      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[24rem_1fr]">
        <BookingForm initialResourceId={typeof resourceId === "string" ? resourceId : ""} />
        <section>
          <h2 className="mb-3 text-2xl font-bold">Your tickets</h2>
          <BookingList />
        </section>
      </div>
    </>
  );
}
