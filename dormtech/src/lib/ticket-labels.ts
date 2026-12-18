import type { TicketCategory, TicketStatus } from "@prisma/client";

export const STATUS_LABELS: Record<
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

export const CATEGORY_LABELS: Record<TicketCategory, string> = {
  PLUMBING: "Hydraulika",
  ELECTRICAL: "Elektryka",
  INTERNET: "Internet / Sieć",
  FURNITURE: "Meble / Wyposażenie",
  CLEANING: "Czystość / Porządek",
  OTHER: "Inne",
};
