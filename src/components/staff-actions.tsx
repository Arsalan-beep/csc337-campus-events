"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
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

export function StaffActions({ booking, onChanged }: { booking: Booking; onChanged: () => void }) {
  const change = useMutation({
    mutationFn: (status: BookingStatus) =>
      fetchJson<Booking>(`/api/staff/bookings/${booking.id}/status`, { method: "PATCH", body: { status } }),
    onSuccess: ({ status }) => toast.success(`${booking.student?.name}: ${status}`),
    onError: (error) => toast.error(error.message),
    onSettled: onChanged,
  });

  if (NEXT[booking.status].length === 0) return <span className="text-sm text-muted">Finished</span>;
  return (
    <div className="flex gap-2">
      {NEXT[booking.status].map(({ status, label }) => (
        <button
          key={status}
          type="button"
          onClick={() => change.mutate(status)}
          disabled={change.isPending}
          className={`btn min-h-10 px-3 text-sm ${status === "cancelled" ? "btn-quiet" : "btn-primary"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
