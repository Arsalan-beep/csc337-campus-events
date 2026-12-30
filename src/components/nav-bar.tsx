import Link from "next/link";
import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

/** Server Component. Only the parts that need the browser are Client Components. */
export function NavBar() {
  return (
    <header className="sticky top-0 z-20 bg-nav text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 px-4 py-2 sm:px-6">
        <Link href="/" className="mr-auto py-2 font-display text-xl font-bold tracking-tight">
          CUI Campus Events
        </Link>
        <NavLinks />
        <ThemeToggle />
      </div>
    </header>
  );
}
