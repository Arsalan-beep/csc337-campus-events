"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SessionProvider } from "next-auth/react";
import { useState, type ReactNode } from "react";
import { RequestError } from "@/lib/fetch-json";

const isRefusal = (error: Error) => error instanceof RequestError && error.status >= 400 && error.status < 500;

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 10_000,
            // Repeating a request the server refused (4xx) cannot help. Retry other failures once.
            retry: (count, error) => count < 1 && !isRefusal(error),
          },
        },
      }),
  );
  return (
    <SessionProvider refetchOnWindowFocus={false}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </SessionProvider>
  );
}
