import type { Resource } from "./types";

/** A calendar file (iCalendar) inside a link, so no extra request is needed. */
export function calendarLink({ id, name, location, description, startTime, endTime }: Resource): string {
  const stamp = (iso: string) => iso.replace(/[-:]|\.\d{3}/g, "");
  const escape = (text: string) => text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CUI Campus Events//EN",
    "BEGIN:VEVENT",
    `UID:${id}@cui-campus-events`,
    `DTSTAMP:${stamp(startTime)}`,
    `DTSTART:${stamp(startTime)}`,
    `DTEND:${stamp(endTime)}`,
    `SUMMARY:${escape(name)}`,
    `LOCATION:${escape(location)}`,
    `DESCRIPTION:${escape(description)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join("\r\n"))}`;
}
