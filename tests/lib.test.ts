import { calendarLink } from "@/lib/calendar";
import { eventSchema, toPakistanInput } from "@/lib/event-schema";
import { timeUntil } from "@/lib/format";
import { parseResourceQuery, resourcesUrl } from "@/lib/resource-query";

test("timeUntil shows the two largest units, and null when the time has passed", () => {
  const now = Date.parse("2027-01-01T00:00:00Z");
  expect(timeUntil("2027-01-04T04:30:00Z", now)).toBe("3 d 4 h");
  expect(timeUntil("2027-01-01T00:09:30Z", now)).toBe("9 min 30 s");
  expect(timeUntil("2026-12-31T00:00:00Z", now)).toBeNull();
});

test("the filters survive the way into the URL and back, and nonsense is ignored", () => {
  const query = { q: "git & co", category: "workshop", free: true, sort: "seats", page: 2 } as const;
  const params = Object.fromEntries(new URL(resourcesUrl(query), "http://x").searchParams);
  expect(parseResourceQuery(params)).toEqual(query);
  expect(resourcesUrl(parseResourceQuery({ category: "party", page: "-1", sort: "x" }))).toBe("/resources");
});

test("event form times are Pakistan time and are sent as UTC", () => {
  const input = {
    name: "A",
    category: "talk",
    location: "B",
    startTime: "2027-03-01T10:00",
    endTime: "2027-03-01T12:00",
    totalSeats: "20",
    description: "",
  };
  const event = eventSchema.parse(input);
  expect(event).toMatchObject({ startTime: "2027-03-01T05:00:00.000Z", totalSeats: 20 });
  expect(toPakistanInput(event.startTime)).toBe(input.startTime);
  expect(eventSchema.safeParse({ ...input, endTime: "2027-03-01T09:00" }).success).toBe(false);
});

test("the calendar file has UTC times and escaped text", () => {
  const link = calendarLink({
    id: "e1",
    name: "Talk, part 1",
    category: "talk",
    description: "",
    location: "Hall",
    startTime: "2027-03-01T05:00:00.000Z",
    endTime: "2027-03-01T07:00:00.000Z",
    totalSeats: 1,
    availableSeats: 1,
  });
  const file = decodeURIComponent(link);
  expect(file).toContain("DTSTART:20270301T050000Z");
  expect(file).toContain("SUMMARY:Talk\\, part 1");
});
