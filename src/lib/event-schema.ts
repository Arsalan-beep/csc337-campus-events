import { z } from "zod";
import { CATEGORIES } from "./categories";
import type { Resource } from "./types";

/** Date fields of the form are Pakistan time (UTC+5 all year). The API stores UTC. */
const pakistanTime = (message: string) =>
  z
    .string(message)
    .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, message)
    .transform((value) => new Date(`${value}:00+05:00`).toISOString());

export const toPakistanInput = (iso: string) =>
  new Date(new Date(iso).getTime() + 5 * 3_600_000).toISOString().slice(0, 16);

export const eventSchema = z
  .object({
    name: z.string().trim().min(1, "Enter a name").max(120, "Use at most 120 characters"),
    category: z.enum(CATEGORIES, "Choose a category"),
    location: z.string().trim().min(1, "Enter a place").max(120, "Use at most 120 characters"),
    startTime: pakistanTime("Enter the start"),
    endTime: pakistanTime("Enter the end"),
    totalSeats: z.coerce.number("Enter the seats").int("Use a whole number").min(1, "At least 1 seat"),
    description: z.string().trim().max(2000, "Use at most 2000 characters"),
  })
  .refine((e) => e.endTime > e.startTime, { path: ["endTime"], message: "The end must be after the start" });

export type EventInput = z.infer<typeof eventSchema>;
export type EventErrors = Partial<Record<keyof Resource, string>>;
