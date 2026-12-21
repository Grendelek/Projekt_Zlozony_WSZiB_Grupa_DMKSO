import { Prisma, TicketStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export class ResidentTicketError extends Error {
  constructor(
    message: string,
    public readonly httpStatus: number,
  ) {
    super(message);
    this.name = "ResidentTicketError";
  }
}

export type ResidentTicketChanges = {
  title?: string;
  description?: string;
};

const locationSelect = {
  id: true,
  building: true,
  floor: true,
  roomOrArea: true,
  description: true,
} satisfies Prisma.LocationSelect;

const NOT_FOUND = "Nie znaleziono zgłoszenia";
const NOT_EDITABLE = "Można zmieniać tylko zgłoszenia w statusie NEW";

// cudze zgłoszenie = 404, żeby nie zdradzać, że istnieje
export async function getResidentTicket(ticketId: string, reporterId: string) {
  const ticket = await prisma.ticket.findFirst({
    where: { id: ticketId, reporterId },
    include: {
      location: { select: locationSelect },
      history: {
        orderBy: { changedAt: "asc" },
        select: {
          id: true,
          oldStatus: true,
          newStatus: true,
          comment: true,
          changedAt: true,
        },
      },
    },
  });

  if (!ticket) throw new ResidentTicketError(NOT_FOUND, 404);
  return ticket;
}

// nic się nie zmieniło: brak/cudze -> 404, status inny niż NEW -> 409
async function explainRejected(ticketId: string, reporterId: string): Promise<never> {
  const ticket = await prisma.ticket.findFirst({
    where: { id: ticketId, reporterId },
    select: { status: true },
  });
  if (!ticket) throw new ResidentTicketError(NOT_FOUND, 404);
  throw new ResidentTicketError(NOT_EDITABLE, 409);
}

export async function updateResidentTicket(
  ticketId: string,
  reporterId: string,
  changes: ResidentTicketChanges,
) {
  const data: Prisma.TicketUpdateManyMutationInput = {};

  if (changes.title !== undefined) {
    const title = changes.title.trim();
    if (!title) throw new ResidentTicketError("Tytuł jest wymagany", 400);
    data.title = title;
  }
  if (changes.description !== undefined) {
    const description = changes.description.trim();
    if (!description) throw new ResidentTicketError("Opis jest wymagany", 400);
    data.description = description;
  }
  if (Object.keys(data).length === 0) {
    throw new ResidentTicketError("Podaj tytuł i/lub opis", 400);
  }

  // warunek w samym zapytaniu, żeby nie nadpisać zmiany statusu przez admina
  const result = await prisma.ticket.updateMany({
    where: { id: ticketId, reporterId, status: TicketStatus.NEW },
    data,
  });
  if (result.count !== 1) return explainRejected(ticketId, reporterId);

  const updated = await prisma.ticket.findUnique({
    where: { id: ticketId },
    include: { location: { select: locationSelect } },
  });
  if (!updated) throw new ResidentTicketError(NOT_FOUND, 404);
  return updated;
}

export async function deleteResidentTicket(ticketId: string, reporterId: string) {
  // historia usuwa się kaskadowo
  const result = await prisma.ticket.deleteMany({
    where: { id: ticketId, reporterId, status: TicketStatus.NEW },
  });
  if (result.count !== 1) return explainRejected(ticketId, reporterId);
}
