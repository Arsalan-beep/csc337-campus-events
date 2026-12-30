import type { BookingStatus } from "@/lib/types";

const styles: Record<BookingStatus, string> = {
  pending: "bg-wait-soft text-wait",
  confirmed: "bg-good-soft text-good",
  completed: "bg-calm-soft text-calm",
  cancelled: "bg-seat-free text-muted",
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return <span className={`rounded-md px-2 py-0.5 text-sm font-semibold capitalize ${styles[status]}`}>{status}</span>;
}
