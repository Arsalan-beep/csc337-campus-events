"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { fetchJson } from "@/lib/fetch-json";
import type { Booking, BookingStatus } from "@/lib/types";

const NEXT: Record<BookingStatus, { status: BookingStatus; label: string }[]> = {
  pending: [
    { status: "confirmed", label: "Confirm" },
    { status: "cancelled", label: "Cancel" },
  ],
  confirmed: [
    { status: "completed", label: "Complete" },
    { status: "cancelled", label: "Cancel" },
  ],
  completed: [],
  cancelled: [],
};

export function StaffActions({ bookingId, status }: { bookingId: string; status: BookingStatus }) {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const change = useMutation({
    mutationFn: (next: BookingStatus) =>
      fetchJson<Booking>(`/api/staff/bookings/${bookingId}/status`, { method: "PATCH", body: { status: next } }),
    onSettled: () => startTransition(() => router.refresh()), // reload the table from the server
  });

  if (NEXT[status].length === 0) return <span className="text-sm text-muted">Finished</span>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {NEXT[status].map((action) => (
        <button
          key={action.status}
          type="button"
          onClick={() => change.mutate(action.status)}
          disabled={change.isPending || refreshing}
          className="btn btn-quiet px-3 text-sm"
        >
          {action.label}
        </button>
      ))}
      {change.isError && (
        <p role="alert" className="w-full text-sm text-red-800">
          {change.error.message}
        </p>
      )}
    </div>
  );
}
