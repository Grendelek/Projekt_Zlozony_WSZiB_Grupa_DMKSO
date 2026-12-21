import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 px-6 py-16 font-sans">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-8 shadow-sm">
        <p className="text-sm font-medium text-zinc-500">Projekt DormTech</p>
        <h1 className="mt-2 text-3xl font-semibold text-black">
          DormTech — zgłoszenia usterek w akademiku
        </h1>
        <p className="mt-4 text-zinc-600">
          Zgłoś usterkę i śledź jej status.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/login"
            className="flex h-11 items-center justify-center rounded-full bg-black px-5 text-white"
          >
            Zaloguj się
          </Link>
          <Link
            href="/register"
            className="flex h-11 items-center justify-center rounded-full border border-black/10 px-5"
          >
            Załóż konto
          </Link>
        </div>
      </div>
    </main>
  );
}