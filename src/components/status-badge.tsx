import type { BookingStatus } from "@/lib/types";

const styles: Record<BookingStatus, string> = {
  pending: "bg-amber-100 text-amber-950",
  confirmed: "bg-green-100 text-green-950",
  completed: "bg-indigo-100 text-indigo-950",
  cancelled: "bg-slate-200 text-slate-800",
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return <span className={`rounded px-2 py-0.5 text-sm font-semibold capitalize ${styles[status]}`}>{status}</span>;
}
