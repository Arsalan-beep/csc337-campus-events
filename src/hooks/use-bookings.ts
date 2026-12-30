"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { BookingInput } from "@/lib/booking-schema";
import { fetchJson } from "@/lib/fetch-json";
import type { Booking, Page, Resource } from "@/lib/types";

const BOOKINGS = ["bookings", "mine"];
const RESOURCES = ["resources"];
export const OPTIMISTIC_PREFIX = "optimistic-";

/** Asked again every 20 seconds while the tab is visible, so a confirmation by staff appears by itself. */
const LIVE = { refetchInterval: 20_000 };

export const useMyBookings = () =>
  useQuery({
    queryKey: BOOKINGS,
    queryFn: async () => (await fetchJson<{ data: Booking[] }>("/api/bookings")).data,
    ...LIVE,
  });

export const useResources = () =>
  useQuery({
    queryKey: RESOURCES,
    queryFn: async () => (await fetchJson<Page<Resource>>("/api/resources")).data,
    ...LIVE,
  });

/** Stops running refetches (they would overwrite our guess) and remembers the lists for a rollback. */
async function takeSnapshot(queryClient: QueryClient) {
  await Promise.all([
    queryClient.cancelQueries({ queryKey: BOOKINGS }),
    queryClient.cancelQueries({ queryKey: RESOURCES }),
  ]);
  return {
    bookings: queryClient.getQueryData<Booking[]>(BOOKINGS),
    resources: queryClient.getQueryData<Resource[]>(RESOURCES),
  };
}
type Snapshot = Awaited<ReturnType<typeof takeSnapshot>>;

function restore(queryClient: QueryClient, snapshot: Snapshot | undefined) {
  if (snapshot?.bookings) queryClient.setQueryData(BOOKINGS, snapshot.bookings);
  if (snapshot?.resources) queryClient.setQueryData(RESOURCES, snapshot.resources);
}

/** Changes the seats left in the browser's copy, never below zero. */
function shiftSeats(queryClient: QueryClient, resourceId: string, change: number) {
  queryClient.setQueryData<Resource[]>(RESOURCES, (list) =>
    list?.map((r) => (r.id === resourceId ? { ...r, availableSeats: Math.max(0, r.availableSeats + change) } : r)),
  );
}

/** Success or failure: replace our guess with what the server really has. */
const reload = (queryClient: QueryClient) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: BOOKINGS }),
    queryClient.invalidateQueries({ queryKey: RESOURCES }),
  ]);

/** Creates a booking. It is shown in the list at once and removed again if the API refuses it. */
export function useCreateBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: BookingInput) => fetchJson<Booking>("/api/bookings", { method: "POST", body: input }),
    onMutate: async (input) => {
      const snapshot = await takeSnapshot(queryClient);
      const resource = snapshot.resources?.find((r) => r.id === input.resourceId);
      if (snapshot.bookings && resource) {
        const optimistic: Booking = {
          ...input,
          id: OPTIMISTIC_PREFIX + crypto.randomUUID(),
          resource,
          status: "pending",
          createdAt: new Date().toISOString(),
        };
        queryClient.setQueryData<Booking[]>(BOOKINGS, [optimistic, ...snapshot.bookings]);
      }
      shiftSeats(queryClient, input.resourceId, -input.seats);
      return snapshot;
    },
    onError: (_error, _input, snapshot) => restore(queryClient, snapshot),
    onSettled: () => reload(queryClient),
  });
}

/** Cancels a booking, with the same optimistic update and rollback. */
export function useCancelBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id }: Booking) => fetchJson<Booking>(`/api/bookings/${id}/cancel`, { method: "PATCH" }),
    onMutate: async (booking) => {
      const snapshot = await takeSnapshot(queryClient);
      queryClient.setQueryData<Booking[]>(BOOKINGS, (list) =>
        list?.map((b) => (b.id === booking.id ? { ...b, status: "cancelled" } : b)),
      );
      shiftSeats(queryClient, booking.resourceId, booking.seats);
      return snapshot;
    },
    onError: (_error, _booking, snapshot) => restore(queryClient, snapshot),
    onSettled: () => reload(queryClient),
  });
}
