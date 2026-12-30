"use client";

import { useSearchParams } from "next/navigation";
import { getSession, signIn } from "next-auth/react";
import { useState, type FormEvent } from "react";

/** Only paths inside this site, so a crafted link cannot send users elsewhere after login. */
function safePath(url: string | null): string | null {
  if (!url) return null;
  try {
    const target = new URL(url, window.location.origin);
    return target.origin === window.location.origin ? target.pathname + target.search : null;
  } catch {
    return null;
  }
}

export function LoginForm() {
  const callbackUrl = useSearchParams().get("callbackUrl");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const username = String(form.get("username")).trim();
    const password = String(form.get("password"));
    if (!username || !password) return setError("Enter your username and password.");

    setBusy(true);
    setError("");
    const result = await signIn("credentials", { username, password, redirect: false }).catch(() => undefined);
    if (result?.ok) {
      const session = await getSession();
      const home = session?.user.role === "staff" ? "/staff" : "/dashboard";
      // A full page load, so no page rendered for the previous user stays in memory.
      window.location.assign(safePath(callbackUrl) ?? home);
      return;
    }
    setBusy(false);
    setError(
      result?.error === "CredentialsSignin"
        ? "Wrong username or password."
        : "Login is not available right now. Please try again shortly.",
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="panel mt-6 grid gap-5">
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      <div>
        <label htmlFor="username" className="mb-1.5 block font-semibold">
          Username
        </label>
        <input id="username" name="username" autoComplete="username" autoCapitalize="none" className="field" />
      </div>
      <div>
        <label htmlFor="password" className="mb-1.5 block font-semibold">
          Password
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" className="field" />
      </div>
      <button className="btn btn-primary" disabled={busy}>
        {busy ? "Logging in…" : "Log in"}
      </button>
      <p className="border-t border-line pt-4 text-sm text-muted">
        Test accounts: <b>student1</b> or <b>staff1</b>, password <b>pass1234</b>
      </p>
    </form>
  );
}
