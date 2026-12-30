import type { Category } from "./categories";

export type Role = "student" | "staff";
export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";

/** A: an event with a limited number of seats. */
export interface Resource {
  id: string;
  name: string;
  category: Category;
  description: string;
  location: string;
  startTime: string;
  endTime: string;
  totalSeats: number;
  availableSeats: number;
}

/** B: a student's reservation of seats at one event. */
export interface Booking {
  id: string;
  resourceId: string;
  resource: Pick<Resource, "name" | "category" | "location" | "startTime" | "endTime">;
  seats: number;
  status: BookingStatus;
  createdAt: string;
  student?: { username: string; name: string };
}

export interface Page<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}
