import { redirect } from "next/navigation";
import {
  Role,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { LogoutButton } from "@/components/logout-button";
import { TicketFilters } from "@/components/ticket-filters";
import { parseTicketFilters } from "@/lib/ticket-filters";
import { AdminTicketActions } from "./admin-ticket-actions";

type AdminTicketItem = {
  id: string;
  title: string;
  description: string;
  category: TicketCategory;
  status: TicketStatus;
  priority: TicketPriority;
  createdAt: Date | string;
  reporter: {
    firstName: string;
    lastName: string;
    email: string;
    roomNumber: string | null;
  };
  location: { building: string; floor: number; roomOrArea: string };
  assignee: { firstName: string; lastName: string; email: string } | null;
};

const STATUS_LABELS: Record<
  TicketStatus,
  { label: string; badgeClass: string }
> = {
  NEW: {
    label: "Nowe",
    badgeClass: "bg-blue-100 text-blue-800 border-blue-200",
  },
  IN_PROGRESS: {
    label: "W trakcie",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
  },
  RESOLVED: {
    label: "Rozwiązane",
    badgeClass: "bg-green-100 text-green-800 border-green-200",
  },
  REJECTED: {
    label: "Odrzucone",
    badgeClass: "bg-red-100 text-red-800 border-red-200",
  },
};

const PRIORITY_LABELS: Record<
  TicketPriority,
  { label: string; badgeClass: string }
> = {
  LOW: {
    label: "Niski",
    badgeClass: "bg-gray-100 text-gray-800 border-gray-200",
  },
  MEDIUM: {
    label: "Średni",
    badgeClass: "bg-yellow-100 text-yellow-800 border-yellow-200",
  },
  HIGH: {
    label: "Wysoki",
    badgeClass: "bg-orange-100 text-orange-800 border-orange-200",
  },
  URGENT: {
    label: "Pilny",
    badgeClass: "bg-red-100 text-red-800 border-red-200",
  },
};

const CATEGORY_LABELS: Record<TicketCategory, string> = {
  PLUMBING: "Hydraulika",
  ELECTRICAL: "Elektryka",
  INTERNET: "Internet / Sieć",
  FURNITURE: "Meble / Wyposażenie",
  CLEANING: "Czystość / Porządek",
  OTHER: "Inne",
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; category?: string }>;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  if (session.user.role !== Role.ADMIN) {
    return (
      <main className="mx-auto max-w-4xl p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-zinc-100">Brak uprawnień</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Ten widok jest tylko dla administratora. Zalogowano jako:{" "}
          <strong>{session.user.email}</strong>
        </p>
        <a
          href="/dashboard"
          className="mt-4 inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Wróć do panelu
        </a>
      </main>
    );
  }
  const params = await searchParams;
  const filters = parseTicketFilters(params);
  const hasFilters = Boolean(filters.status || filters.category);
  const tickets: AdminTicketItem[] = await prisma.ticket.findMany({
    where: {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.category ? { category: filters.category } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      reporter: {
        select: {
          firstName: true,
          lastName: true,
          email: true,
          roomNumber: true,
        },
      },
      location: { select: { building: true, floor: true, roomOrArea: true } },
      assignee: { select: { firstName: true, lastName: true, email: true } },
    },
  });
  return (
    <main className="mx-auto max-w-4xl p-6 sm:p-8">
      <div className="flex flex-col gap-4 border-b border-zinc-700 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Kolejka zgłoszeń</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Zalogowano jako: <strong>{session.user.email}</strong> (
            {session.user.role}) · Zgłoszeń: {tickets.length}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="/admin/users"
            className="rounded-md border border-zinc-600 bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-100 hover:bg-zinc-700 transition-colors"
          >
            Użytkownicy i role
          </a>
          <LogoutButton />
        </div>
      </div>
      <TicketFilters
        action="/admin"
        status={filters.status ?? ""}
        category={filters.category ?? ""}
      />
      <section className="mt-6">
        {tickets.length === 0 ? (
          <div className="rounded-lg border border-dashed border-zinc-700 bg-zinc-900 p-10 text-center">
            <p className="text-base font-medium text-zinc-100">
              {hasFilters
                ? "Brak zgłoszeń dla wybranych filtrów."
                : "Nie ma jeszcze żadnych zgłoszeń."}
            </p>
          </div>
        ) : (
          <ul className="space-y-4">
            {tickets.map((ticket) => {
              const statusInfo = STATUS_LABELS[ticket.status];
              const priorityInfo = PRIORITY_LABELS[ticket.priority];
              return (
                <li
                  key={ticket.id}
                  className="rounded-lg border border-zinc-700 bg-zinc-900 p-5 shadow-sm"
                >
                  <details>
                    <summary className="cursor-pointer list-none">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="text-xs font-medium uppercase tracking-wide text-zinc-400">
                            {CATEGORY_LABELS[ticket.category]}
                          </span>
                          <h2 className="mt-0.5 text-lg font-semibold text-zinc-100">
                            {ticket.title}
                          </h2>
                          <p className="mt-1 text-sm text-zinc-400">
                            Zgłosił: {ticket.reporter.firstName}{" "}
                            {ticket.reporter.lastName} · Pokój{" "}
                            {ticket.reporter.roomNumber ?? "—"} ·{" "}
                            {ticket.reporter.email}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusInfo.badgeClass}`}
                          >
                            {statusInfo.label}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${priorityInfo.badgeClass}`}
                          >
                            {priorityInfo.label}
                          </span>
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-zinc-300 line-clamp-2">
                        {ticket.description}
                      </p>
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-700 pt-3 text-xs text-zinc-400">
                        <span>
                          Lokalizacja:{" "}
                          <strong className="font-medium text-zinc-200">
                            Budynek {ticket.location.building}, p.{" "}
                            {ticket.location.floor} –{" "}
                            {ticket.location.roomOrArea}
                          </strong>
                        </span>
                        <span>
                          Utworzono:{" "}
                          {new Date(ticket.createdAt).toLocaleDateString(
                            "pl-PL",
                            {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            }
                          )}
                        </span>
                      </div>
                      <p className="mt-2 text-xs font-medium text-blue-600">
                        Kliknij, żeby zobaczyć szczegóły
                      </p>
                    </summary>
                    <div className="mt-4 rounded-md bg-zinc-950 p-4 text-sm text-zinc-300">
                      <p className="font-medium text-zinc-100">
                        Szczegóły zgłoszenia
                      </p>
                      <p className="mt-2 whitespace-pre-wrap">
                        {ticket.description}
                      </p>
                      <p className="mt-3 text-xs text-zinc-400">
                        Zgłaszający: {ticket.reporter.firstName}{" "}
                        {ticket.reporter.lastName} · {ticket.reporter.email} ·
                        Pokój {ticket.reporter.roomNumber ?? "—"}
                      </p>
                      <p className="mt-1 text-xs text-zinc-400">
                        Przypisany:{" "}
                        {ticket.assignee
                          ? `${ticket.assignee.firstName} ${ticket.assignee.lastName} · ${ticket.assignee.email}`
                          : "Nie przypisano"}
                      </p>
                      <p className="mt-1 text-xs text-zinc-400">
                        ID zgłoszenia: {ticket.id}
                      </p>
                      <AdminTicketActions
                        id={ticket.id}
                        status={ticket.status}
                        priority={ticket.priority}
                      />
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
