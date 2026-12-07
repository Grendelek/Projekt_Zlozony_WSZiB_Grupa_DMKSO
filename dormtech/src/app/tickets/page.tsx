import { auth } from "@/auth";
import { LogoutButton } from "@/components/logout-button";

export default async function TicketsPage() {
  const session = await auth();

  return (
    <main className="p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Panel Mieszkańca – Zgłoszenia</h1>
          <p className="mt-2 text-gray-600">
            Funkcjonalność zgłoszeń wkrótce. Zalogowano jako:{" "}
            <strong>{session?.user?.email}</strong> ({session?.user?.role})
          </p>
        </div>
        <LogoutButton />
      </div>
    </main>
  );
}
