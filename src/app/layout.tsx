import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/figtree";
import { Footer } from "@/components/footer";
import { NavBar } from "@/components/nav-bar";
import { Providers } from "@/components/providers";
import { themeScript } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "CUI Campus Events", template: "%s | CUI Campus Events" },
  description: "Browse campus events and reserve your seats online.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The theme script changes <html> before React starts, hence suppressHydrationWarning.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <Providers>
          <NavBar />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-10 sm:px-6">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
