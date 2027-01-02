export type AdminTicketStatus = "NEW" | "IN_PROGRESS" | "RESOLVED" | "REJECTED";

export type AdminTicketPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type AdminTicketValues = {
  status: AdminTicketStatus;
  priority: AdminTicketPriority;
};

export type AdminTicketPatch = Partial<AdminTicketValues>;

export const ADMIN_TICKET_STATUS_LABELS: Record<AdminTicketStatus, string> = {
  NEW: "Nowe",
  IN_PROGRESS: "W trakcie",
  RESOLVED: "Rozwiązane",
  REJECTED: "Odrzucone",
};

export const ADMIN_TICKET_PRIORITY_LABELS: Record<AdminTicketPriority, string> =
  {
    LOW: "Niski",
    MEDIUM: "Średni",
    HIGH: "Wysoki",
    URGENT: "Pilny",
  };

export const ADMIN_TICKET_PRIORITIES: AdminTicketPriority[] = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "URGENT",
];

const ALLOWED_NEXT_STATUSES: Record<AdminTicketStatus, AdminTicketStatus[]> = {
  NEW: ["IN_PROGRESS"],
  IN_PROGRESS: ["RESOLVED", "REJECTED"],
  RESOLVED: ["IN_PROGRESS"],
  REJECTED: ["IN_PROGRESS"],
};

export function getAdminTicketStatusOptions(
  currentStatus: AdminTicketStatus
): AdminTicketStatus[] {
  return [currentStatus, ...ALLOWED_NEXT_STATUSES[currentStatus]];
}

export function buildAdminTicketPatch(
  current: AdminTicketValues,
  selected: AdminTicketValues
): AdminTicketPatch {
  const patch: AdminTicketPatch = {};

  if (selected.status !== current.status) {
    patch.status = selected.status;
  }

  if (selected.priority !== current.priority) {
    patch.priority = selected.priority;
  }

  return patch;
}
