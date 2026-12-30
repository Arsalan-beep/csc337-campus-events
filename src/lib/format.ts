// The time zone is fixed so the server and every browser print the same text.
const timeZone = "Asia/Karachi";
const day = new Intl.DateTimeFormat("en-GB", { timeZone, day: "2-digit" });
const month = new Intl.DateTimeFormat("en-GB", { timeZone, month: "short" });
const date = new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "short", day: "numeric", month: "short", year: "numeric" });
const time = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit" });

export const formatDay = (iso: string) => day.format(new Date(iso));
export const formatMonth = (iso: string) => month.format(new Date(iso));
export const formatDate = (iso: string) => date.format(new Date(iso));
export const formatTimeRange = (start: string, end: string) =>
  `${time.format(new Date(start))} to ${time.format(new Date(end))}`;

/** "3 d 4 h", "5 h 12 min", "9 min 30 s": the two largest units. Null when the time has passed. */
export function timeUntil(iso: string, now: number): string | null {
  const seconds = Math.floor((new Date(iso).getTime() - now) / 1000);
  if (seconds <= 0) return null;
  const parts: [number, string][] = [
    [Math.floor(seconds / 86_400), "d"],
    [Math.floor(seconds / 3600) % 24, "h"],
    [Math.floor(seconds / 60) % 60, "min"],
    [seconds % 60, "s"],
  ];
  const start = parts.findIndex(([value]) => value > 0);
  return parts
    .slice(start, start + 2)
    .map(([value, unit]) => `${value} ${unit}`)
    .join(" ");
}

/** Few seats left because others took them. A small event that is still empty is not "almost full". */
export const isAlmostFull = (available: number, total: number) => available <= 5 && available < total;

export function availabilityText(available: number, total: number): string {
  if (available === 0) return "Fully booked";
  if (isAlmostFull(available, total)) return `Only ${available} of ${total} seats left`;
  return `${available} of ${total} seats left`;
}
