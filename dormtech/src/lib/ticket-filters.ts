import { TicketCategory, TicketStatus } from "@prisma/client";

export function parseTicketFilters(input: {
  status?: string;
  category?: string;
}) {
  const status = Object.values(TicketStatus).includes(input.status as TicketStatus)
    ? (input.status as TicketStatus)
    : undefined;
  const category = Object.values(TicketCategory).includes(
    input.category as TicketCategory,
  )
    ? (input.category as TicketCategory)
    : undefined;

  return { status, category };
}
