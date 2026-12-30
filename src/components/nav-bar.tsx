import Link from "next/link";
import { NavLinks } from "./nav-links";

/** Server Component. Only the part that depends on the login is a Client Component. */
export function NavBar() {
  return (
    <header className="bg-ink text-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3">
        <Link href="/" className="py-2 text-lg font-bold tracking-tight">
          CUI Campus Events
        </Link>
        <NavLinks />
      </div>
    </header>
  );
}
