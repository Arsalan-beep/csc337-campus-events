import { student } from "@/lib/student";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap justify-between gap-x-6 gap-y-1 px-4 py-6 text-sm text-muted">
        <p>
          <span className="font-semibold text-ink">{student.name}</span>, {student.registrationNo}
        </p>
        <p>CSC337 Advanced Web Technologies, Lab Final</p>
      </div>
    </footer>
  );
}
