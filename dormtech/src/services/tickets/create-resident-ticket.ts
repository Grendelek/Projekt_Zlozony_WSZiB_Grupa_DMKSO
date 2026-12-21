import { Prisma, TicketCategory, TicketStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export class TicketCreateError extends Error {
  constructor(
    message: string,
    public readonly httpStatus: number,
  ) {
    super(message);
    this.name = "TicketCreateError";
  }
}

export type CreateResidentTicketInput = {
  title: string;
  description: string;
  category: string;
  locationId: string;
};

const CATEGORIES = new Set<string>(Object.values(TicketCategory));

export async function createResidentTicket(
  reporterId: string,
  input: CreateResidentTicketInput,
) {
  const title = input.title?.trim() ?? "";
  const description = input.description?.trim() ?? "";
  const locationId = input.locationId?.trim() ?? "";
  const category = input.category?.trim() ?? "";

  if (!title) throw new TicketCreateError("Tytuł jest wymagany", 400);
  if (!description) throw new TicketCreateError("Opis jest wymagany", 400);
  if (!locationId) throw new TicketCreateError("Lokalizacja jest wymagana", 400);
  if (!CATEGORIES.has(category)) {
    throw new TicketCreateError("Nieprawidłowa kategoria", 400);
  }

  const location = await prisma.location.findUnique({ where: { id: locationId } });
  if (!location) throw new TicketCreateError("Nie znaleziono lokalizacji", 400);

  try {
    return await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const ticket = await tx.ticket.create({
        data: {
          title,
          description,
          category: category as TicketCategory,
          status: TicketStatus.NEW,
          reporterId,
          locationId,
        },
        include: {
          location: {
            select: {
              id: true,
              building: true,
              floor: true,
              roomOrArea: true,
              description: true,
            },
          },
        },
      });

      await tx.ticketStatusHistory.create({
        data: {
          ticketId: ticket.id,
          oldStatus: null,
          newStatus: TicketStatus.NEW,
          comment: "Utworzono zgłoszenie",
          changedById: reporterId,
        },
      });

      return ticket;
    });
  } catch {
    throw new TicketCreateError("Nie udało się utworzyć zgłoszenia", 500);
  }
}