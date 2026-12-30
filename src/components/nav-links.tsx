"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";

/**
 * Reads the session in the browser. Reading it in the layout on the server would need
 * cookies(), and that would turn every static page into a dynamic one.
 */
export function NavLinks() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const role = session?.user.role;

  const links = [
    { href: "/resources", label: "Events" },
    ...(role === "staff" ? [{ href: "/staff", label: "Manage" }] : []),
    ...(role !== "staff" ? [{ href: "/dashboard", label: "My reservations" }] : []),
  ];

  return (
    <nav aria-label="Main" className="order-last flex w-full flex-wrap items-center gap-x-5 text-sm sm:order-none sm:w-auto">
      {links.map(({ href, label }) => {
        const active = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`border-b-2 py-2 hover:border-marigold ${active ? "border-marigold" : "border-transparent"}`}
          >
            {label}
          </Link>
        );
      })}
      {session ? (
        <button type="button" onClick={() => signOut({ callbackUrl: "/" })} className="py-2 underline underline-offset-4">
          Log out ({session.user.username})
        </button>
      ) : (
        <Link href="/login" className={`py-2 underline underline-offset-4 ${status === "loading" ? "invisible" : ""}`}>
          Log in
        </Link>
      )}
    </nav>
  );
}
