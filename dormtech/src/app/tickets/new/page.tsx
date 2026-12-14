import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { NewTicketForm } from "./new-ticket-form";

export default function NewTicketPage() {
  return (
    <main className="mx-auto max-w-3xl p-6 sm:p-8">
      <div className="flex items-center justify-between border-b border-gray-200 pb-4">
        <div>
          <Link
            href="/tickets"
            className="text-sm font-medium text-blue-600 hover:text-blue-800"
          >
            &larr; Powrót do listy zgłoszeń
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-gray-900">
            Nowe zgłoszenie usterki
          </h1>
        </div>
        <LogoutButton />
      </div>

      <NewTicketForm />
    </main>
  );
}
