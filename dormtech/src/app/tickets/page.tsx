import Link from "next/link";
import { redirect } from "next/navigation";
import { TicketCategory, TicketStatus } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { LogoutButton } from "@/components/logout-button";
import { TicketFilters } from "@/components/ticket-filters";
import { parseTicketFilters } from "@/lib/ticket-filters";
import { CATEGORY_LABELS, STATUS_LABELS } from "@/lib/ticket-labels";

type ResidentTicketItem = {
  id: string;
  title: string;
  description: string;
  category: TicketCategory;
  status: TicketStatus;
  createdAt: Date | string;
  location: {
    building: string;
    floor: number;
    roomOrArea: string;
  };
};

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; category?: string }>;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const params = await searchParams;
  const filters = parseTicketFilters(params);
  const hasFilters = Boolean(filters.status || filters.category);

  const tickets: ResidentTicketItem[] = await prisma.ticket.findMany({
    where: {
      reporterId: session.user.id,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.category ? { category: filters.category } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      location: {
        select: {
          building: true,
          floor: true,
          roomOrArea: true,
        },
      },
    },
  });

  return (
    <main className="mx-auto max-w-4xl p-6 sm:p-8">
      {/* Nagłówek */}
      <div className="flex flex-col gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Moje zgłoszenia</h1>
          <p className="mt-1 text-sm text-gray-600">
            Zalogowano jako: <strong>{session.user.email}</strong>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/tickets/new"
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
          >
            + Nowe zgłoszenie
          </Link>
          <LogoutButton />
        </div>
      </div>

      <TicketFilters
        action="/tickets"
        status={filters.status ?? ""}
        category={filters.category ?? ""}
      />

      {/* Lista zgłoszeń */}
      <section className="mt-6">
        {tickets.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-10 text-center">
            <p className="text-base font-medium text-gray-800">
              {hasFilters
                ? "Brak zgłoszeń dla wybranych filtrów."
                : "Nie masz jeszcze żadnych zgłoszeń."}
            </p>
            {hasFilters ? null : (
              <>
                <p className="mt-1 text-sm text-gray-600">
                  Kliknij przycisk poniżej, aby zgłosić pierwszą usterkę w
                  akademiku.
                </p>
                <Link
                  href="/tickets/new"
                  className="mt-4 inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
                >
                  + Dodaj zgłoszenie
                </Link>
              </>
            )}
          </div>
        ) : (
          <ul className="space-y-4">
            {tickets.map((ticket: ResidentTicketItem) => {
              const statusInfo = STATUS_LABELS[ticket.status];
              return (
                <li
                  key={ticket.id}
                  className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-medium uppercase tracking-wide text-gray-500">
                        {CATEGORY_LABELS[ticket.category]}
                      </span>
                      <h2 className="mt-0.5 text-lg font-semibold text-gray-900">
                        <Link
                          href={`/tickets/${ticket.id}`}
                          className="hover:text-blue-700 hover:underline"
                        >
                          {ticket.title}
                        </Link>
                      </h2>
                    </div>

                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusInfo.badgeClass}`}
                    >
                      {statusInfo.label}
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-gray-700 line-clamp-2">
                    {ticket.description}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 text-xs text-gray-500">
                    <span>
                      Lokalizacja:{" "}
                      <strong className="font-medium text-gray-700">
                        Budynek {ticket.location.building}, p.{" "}
                        {ticket.location.floor} – {ticket.location.roomOrArea}
                      </strong>
                    </span>
                    <span>
                      Utworzono:{" "}
                      {new Date(ticket.createdAt).toLocaleDateString("pl-PL", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
