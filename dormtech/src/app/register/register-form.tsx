"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);

    const form = new FormData(event.currentTarget);
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firstName: String(form.get("firstName") ?? ""),
        lastName: String(form.get("lastName") ?? ""),
        email: String(form.get("email") ?? ""),
        password: String(form.get("password") ?? ""),
      }),
    });

    const body = await res.json();
    setPending(false);

    if (!res.ok) {
      setError(body.error ?? "Nie udało się założyć konta.");
      return;
    }

    router.push("/login?registered=1");
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4 rounded-lg border border-gray-300 p-6">
      <label className="flex flex-col gap-1">
        Imię
        <input className="rounded border px-3 py-2" name="firstName" required />
      </label>
      <label className="flex flex-col gap-1">
        Nazwisko
        <input className="rounded border px-3 py-2" name="lastName" required />
      </label>
      <label className="flex flex-col gap-1">
        E-mail
        <input className="rounded border px-3 py-2" name="email" type="email" required autoComplete="username" />
      </label>
      <label className="flex flex-col gap-1">
        Hasło
        <input className="rounded border px-3 py-2" name="password" type="password" required minLength={8} autoComplete="new-password" />
      </label>
      {error ? <p role="alert" className="text-red-600">{error}</p> : null}
      <button disabled={pending} className="rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-50" type="submit">
        {pending ? "Zakładanie konta..." : "Załóż konto"}
      </button>
    </form>
  );
}
