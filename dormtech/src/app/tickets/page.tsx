import { auth } from "@/auth";

export default async function TicketsPage() {
  const session = await auth();

  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold">Panel Mieszkańca – Zgłoszenia</h1>
      <p className="mt-2 text-gray-600">
        Funkcjonalność zgłoszeń wkrótce. Zalogowano jako:{" "}
        <strong>{session?.user?.email}</strong> ({session?.user?.role})
      </p>
    </main>
  );
}
