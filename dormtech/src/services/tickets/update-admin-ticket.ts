import { Prisma, TicketPriority, TicketStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export class TicketUpdateError extends Error {
  constructor(message: string, public readonly httpStatus: number) {
    super(message);
    this.name = "TicketUpdateError";
  }
}

export type AdminTicketChanges = {
  status?: TicketStatus;
  priority?: TicketPriority;
};

// MVP: nowa usterka trafia do realizacji,
// a rozpoczęta realizacja może zostać zakończona albo odrzucona.
// Zamknięte zgłoszenie można ponownie otworzyć do realizacji, nie wraca do NEW.
const allowedTransitions: Record<TicketStatus, readonly TicketStatus[]> = {
  [TicketStatus.NEW]: [TicketStatus.IN_PROGRESS],
  [TicketStatus.IN_PROGRESS]: [TicketStatus.RESOLVED, TicketStatus.REJECTED],
  [TicketStatus.RESOLVED]: [TicketStatus.IN_PROGRESS],
  [TicketStatus.REJECTED]: [TicketStatus.IN_PROGRESS],
};

export async function updateAdminTicket(
  ticketId: string,
  adminId: string,
  changes: AdminTicketChanges
) {
  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const current = await tx.ticket.findUnique({ where: { id: ticketId } });
    if (!current) {
      throw new TicketUpdateError("Nie znaleziono zgłoszenia", 404);
    }

    const statusChanged =
      changes.status !== undefined && changes.status !== current.status;
    const priorityChanged =
      changes.priority !== undefined && changes.priority !== current.priority;

    if (
      statusChanged &&
      !allowedTransitions[current.status].includes(changes.status!)
    ) {
      throw new TicketUpdateError("Niedozwolona zmiana statusu", 409);
    }

    // Idempotentny PATCH: nie dodajemy historii, jeśli nic się nie zmieniło.
    if (!statusChanged && !priorityChanged) {
      return current;
    }

    const data: Prisma.TicketUpdateManyMutationInput = {};
    if (statusChanged) data.status = changes.status;
    if (priorityChanged) data.priority = changes.priority;

    // Warunek na stary status zapobiega nadpisaniu równoległej zmiany statusu.
    const result = await tx.ticket.updateMany({
      where: { id: ticketId, status: current.status },
      data,
    });
    if (result.count !== 1) {
      throw new TicketUpdateError(
        "Zgłoszenie zostało zmienione. Odśwież dane.",
        409
      );
    }

    // Zapis zmiany statusu i historii należy do tej samej transakcji.
    // Zmiana samego priorytetu nie tworzy wpisu historii STATUSU.
    if (statusChanged) {
      const isReopen =
        (current.status === TicketStatus.RESOLVED ||
          current.status === TicketStatus.REJECTED) &&
        changes.status === TicketStatus.IN_PROGRESS;

      await tx.ticketStatusHistory.create({
        data: {
          ticketId,
          oldStatus: current.status,
          newStatus: changes.status!,
          comment: isReopen ? "Ponownie otwarto zgłoszenie" : null,
          changedById: adminId,
        },
      });
    }

    const updated = await tx.ticket.findUnique({ where: { id: ticketId } });
    if (!updated) {
      throw new TicketUpdateError("Nie znaleziono zgłoszenia", 404);
    }
    return updated;
  });
}
