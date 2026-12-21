"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ADMIN_TICKET_PRIORITIES,
  ADMIN_TICKET_PRIORITY_LABELS,
  ADMIN_TICKET_STATUS_LABELS,
  buildAdminTicketPatch,
  getAdminTicketStatusOptions,
  type AdminTicketPriority,
  type AdminTicketStatus,
} from "./admin-ticket-actions.logic";

type Props = {
  id: string;
  status: AdminTicketStatus;
  priority: AdminTicketPriority;
};

const inputClass =
  "mt-1 block w-full rounded-md border border-zinc-600 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 shadow-sm focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:opacity-50";
const labelClass = "block text-sm font-medium text-zinc-200";
const primaryButton =
  "rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors cursor-pointer";

export function AdminTicketActions({ id, status, priority }: Props) {
  const router = useRouter();
  const [selectedStatus, setSelectedStatus] = useState(status);
  const [selectedPriority, setSelectedPriority] = useState(priority);
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [previousValues, setPreviousValues] = useState({ status, priority });

  if (previousValues.status !== status || previousValues.priority !== priority) {
    setPreviousValues({ status, priority });
    setSelectedStatus(status);
    setSelectedPriority(priority);
  }  
  const statusOptions = getAdminTicketStatusOptions(status);
  const isFinalStatus = statusOptions.length === 1;
  const patch = buildAdminTicketPatch(
    { status, priority },
    { status: selectedStatus, priority: selectedPriority },
  );
  const hasChanges = Object.keys(patch).length > 0;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!hasChanges) return;

    setServerError(null);
    setPending(true);
    try {
      const res = await fetch(`/api/admin/tickets/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setServerError(data?.error ?? "Coś poszło nie tak. Spróbuj ponownie.");
        if (res.status === 409) {
          router.refresh();
        }
        return;
      }

      router.refresh();
    } catch {
      setServerError("Błąd sieci. Spróbuj ponownie.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 border-t border-gray-200 pt-4">
      <p className="font-medium text-zinc-100">Zmień status i priorytet</p>

      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`status-${id}`} className={labelClass}>
            Status
          </label>
          <select
            id={`status-${id}`}
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value as AdminTicketStatus)}
            disabled={pending || isFinalStatus}
            className={inputClass}
          >
            {statusOptions.map((option) => (
              <option key={option} value={option}>
                {ADMIN_TICKET_STATUS_LABELS[option]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`priority-${id}`} className={labelClass}>
            Priorytet
          </label>
          <select
            id={`priority-${id}`}
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value as AdminTicketPriority)}
            disabled={pending}
            className={inputClass}
          >
            {ADMIN_TICKET_PRIORITIES.map((option) => (
              <option key={option} value={option}>
                {ADMIN_TICKET_PRIORITY_LABELS[option]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isFinalStatus && (
        <p className="mt-2 text-xs text-gray-600">
          Status końcowy, nie można go już zmienić. Priorytet nadal można zmienić.
        </p>
      )}

      {serverError && (
        <p
          role="alert"
          className="mt-4 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {serverError}
        </p>
      )}

      <div className="mt-4 flex justify-end">
        <button
          type="submit"
          disabled={pending || !hasChanges}
          className={primaryButton}
        >
          {pending ? "Zapisywanie..." : "Zapisz zmiany"}
        </button>
      </div>
    </form>
  );
}