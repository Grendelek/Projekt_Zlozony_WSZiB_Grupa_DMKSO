import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { auth } from "@/auth";
import { LogoutButton } from "@/components/logout-button";
import { CATEGORY_LABELS, STATUS_LABELS } from "@/lib/ticket-labels";
import {
  getResidentTicket,
  ResidentTicketError,
} from "@/services/tickets/resident-ticket";
import { TicketActions } from "./ticket-actions";

type Props = { params: Promise<{ id: string }> };

type TicketDetails = Prisma.TicketGetPayload<{
  include: { location: true; history: true };
}>;

async function loadTicket(id: string, userId: string): Promise<TicketDetails> {
  try {
    return await getResidentTicket(id, userId);
  } catch (error) {
    if (error instanceof ResidentTicketError && error.httpStatus === 404) {
      notFound();
    }
    throw error;
  }
}

function formatDate(date: Date) {
  return date.toLocaleString("pl-PL", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export default async function TicketPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { id } = await params;
  const ticket = await loadTicket(id, session.user.id);
  const status = STATUS_LABELS[ticket.status];

  return (
    <main className="mx-auto w-full max-w-3xl p-6 sm:p-8">
      <div className="flex items-center justify-between border-b border-zinc-700 pb-4">
        <div>
          <Link
            href="/tickets"
            className="text-sm font-medium text-blue-600 hover:text-blue-800"
          >
            &larr; Powrót do listy zgłoszeń
          </Link>
          <h1 className="mt-1 text-2xl font-bold">Szczegóły zgłoszenia</h1>
        </div>
        <LogoutButton />
      </div>

      <section className="mt-6 rounded-lg border border-zinc-700 bg-zinc-900 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium uppercase tracking-wide text-zinc-400">
            {CATEGORY_LABELS[ticket.category]}
          </span>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${status.badgeClass}`}
          >
            {status.label}
          </span>
        </div>

        <TicketActions
          id={ticket.id}
          title={ticket.title}
          description={ticket.description}
          editable={ticket.status === "NEW"}
        />

        <div className="mt-5 flex flex-wrap justify-between gap-2 border-t border-zinc-700 pt-3 text-xs text-zinc-400">
          <span>
            Lokalizacja:{" "}
            <strong className="font-medium text-zinc-200">
              {ticket.location.building}, p. {ticket.location.floor} –{" "}
              {ticket.location.roomOrArea}
            </strong>
          </span>
          <span>Utworzono: {formatDate(ticket.createdAt)}</span>
        </div>
      </section>

      {ticket.history.length > 0 && (
        <section className="mt-6 rounded-lg border border-zinc-700 bg-zinc-900 p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-zinc-100">
            Historia statusów
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-zinc-300">
            {ticket.history.map((entry) => (
              <li key={entry.id}>
                <span className="text-zinc-500">
                  {formatDate(entry.changedAt)}
                </span>{" "}
                {STATUS_LABELS[entry.newStatus].label}
                {entry.comment && ` – ${entry.comment}`}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
