"use client";

import { useNow } from "@/hooks/use-now";
import { timeUntil } from "@/lib/format";

export function Countdown({ to, className }: { to: string; className?: string }) {
  const now = useNow();
  if (now === null) return null;
  const left = timeUntil(to, now);
  return (
    <span className={`tabular-nums ${className ?? ""}`}>{left ? `Starts in ${left}` : "Started"}</span>
  );
}
