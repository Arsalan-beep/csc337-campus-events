import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <section className="mx-auto max-w-md">
      <h1 className="text-3xl font-bold tracking-tight">Log in</h1>
      {/* Suspense lets the page stay static although the form reads the query string. */}
      <Suspense>
        <LoginForm />
      </Suspense>
    </section>
  );
}
