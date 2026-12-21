"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { TicketCategory, TicketStatus } from "@prisma/client";
import { CATEGORY_LABELS, STATUS_LABELS } from "@/lib/ticket-labels";

type Props = {
  action: string;
  status?: string;
  category?: string;
};

export function TicketFilters({ action, status = "", category = "" }: Props) {
  const router = useRouter();

  function applyFilters(nextStatus: string, nextCategory: string) {
    const params = new URLSearchParams();
    if (nextStatus) params.set("status", nextStatus);
    if (nextCategory) params.set("category", nextCategory);
    const query = params.toString();
    router.push(query ? `${action}?${query}` : action);
  }

  return (
    <div className="mt-6 flex flex-col gap-3 rounded-lg border border-gray-200 bg-gray-50 p-4 sm:flex-row sm:items-end">
      <label className="flex flex-1 flex-col gap-1 text-sm">
        Status
        <select
          value={status}
          onChange={(event) => applyFilters(event.target.value, category)}
          className="rounded border px-3 py-2"
        >
          <option value="">Wszystkie</option>
          {Object.values(TicketStatus).map((value) => (
            <option key={value} value={value}>
              {STATUS_LABELS[value].label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-1 flex-col gap-1 text-sm">
        Kategoria
        <select
          value={category}
          onChange={(event) => applyFilters(status, event.target.value)}
          className="rounded border px-3 py-2"
        >
          <option value="">Wszystkie</option>
          {Object.values(TicketCategory).map((value) => (
            <option key={value} value={value}>
              {CATEGORY_LABELS[value]}
            </option>
          ))}
        </select>
      </label>
      <Link
        href={action}
        className="rounded-md border border-gray-300 px-4 py-2 text-center text-sm"
      >
        Wyczyść
      </Link>
    </div>
  );
}
