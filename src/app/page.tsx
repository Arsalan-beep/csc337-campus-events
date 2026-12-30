import Link from "next/link";

// SSG: built once, no data, the same for everyone.
export const dynamic = "force-static";

const steps = [
  ["Find an event", "Search seminars, workshops and competitions, and see how many seats are left."],
  ["Reserve your seats", "Log in with your student account and choose how many seats you need."],
  ["Get confirmed", "Staff confirm the reservation. You can follow its status, or cancel it if your plans change."],
];

export default function HomePage() {
  return (
    <>
      <section className="max-w-2xl">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Reserve a seat at the next campus event</h1>
        <p className="mt-4 text-lg text-muted">
          CUI Campus Events lists what is happening on campus. Students reserve seats online, staff approve the
          reservations, and nobody is promised a seat that is already taken.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/resources" className="btn btn-primary">
            Browse events
          </Link>
          <Link href="/dashboard" className="btn btn-quiet">
            My reservations
          </Link>
        </div>
      </section>

      <section className="mt-16">
        <h2 className="text-2xl font-bold">How it works</h2>
        <ol className="mt-5 grid gap-6 sm:grid-cols-3">
          {steps.map(([title, text], i) => (
            <li key={title} className="border-t-4 border-marigold pt-4">
              <h3 className="font-semibold">
                {i + 1}. {title}
              </h3>
              <p className="mt-1 text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <p className="mt-12 text-muted">
        Working at the university?{" "}
        <Link href="/staff" className="font-semibold text-brand underline underline-offset-4">
          Manage reservations as staff
        </Link>
      </p>
    </>
  );
}
