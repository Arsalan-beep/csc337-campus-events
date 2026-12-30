"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BookingInput } from "@/lib/booking-schema";
import { fetchJson } from "@/lib/fetch-json";
import type { Booking, Page, Resource } from "@/lib/types";

const BOOKINGS = ["bookings", "mine"];
const RESOURCES = ["resources"];
export const OPTIMISTIC_PREFIX = "optimistic-";

export const useMyBookings = () =>
  useQuery({
    queryKey: BOOKINGS,
    queryFn: async () => (await fetchJson<{ data: Booking[] }>("/api/bookings")).data,
  });

export const useResources = () =>
  useQuery({
    queryKey: RESOURCES,
    queryFn: async () => (await fetchJson<Page<Resource>>("/api/resources")).data,
  });

/** Creates a booking. It is shown in the list at once and removed again if the API refuses it. */
export function useCreateBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: BookingInput) => fetchJson<Booking>("/api/bookings", { method: "POST", body: input }),

    onMutate: async (input) => {
      // A refetch that is already running would overwrite the optimistic row.
      await queryClient.cancelQueries({ queryKey: BOOKINGS });
      const previous = queryClient.getQueryData<Booking[]>(BOOKINGS);
      const resource = queryClient.getQueryData<Resource[]>(RESOURCES)?.find((r) => r.id === input.resourceId);
      if (previous && resource) {
        const optimistic: Booking = {
          ...input,
          id: OPTIMISTIC_PREFIX + crypto.randomUUID(),
          resource,
          status: "pending",
          createdAt: new Date().toISOString(),
        };
        queryClient.setQueryData<Booking[]>(BOOKINGS, [optimistic, ...previous]);
      }
      return { previous };
    },

    onError: (_error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(BOOKINGS, context.previous); // roll back
    },

    // Success or failure: replace our guess with what the server really has.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: BOOKINGS }),
        queryClient.invalidateQueries({ queryKey: RESOURCES }),
      ]),
  });
}

export function useCancelBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => fetchJson<Booking>(`/api/bookings/${id}/cancel`, { method: "PATCH" }),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: BOOKINGS }),
        queryClient.invalidateQueries({ queryKey: RESOURCES }),
      ]),
  });
}
