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

export function availabilityText(available: number, total: number): string {
  if (available === 0) return "Fully booked";
  return `${available} of ${total} seats left`;
}
