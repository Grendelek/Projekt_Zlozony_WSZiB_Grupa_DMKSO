import { beforeEach, describe, expect, it, vi } from "vitest";
import { TicketPriority, TicketStatus } from "@prisma/client";
import { updateAdminTicket } from "./update-admin-ticket";

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  updateMany: vi.fn(),
  createHistory: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn(
      async (
        callback: (tx: {
          ticket: {
            findUnique: typeof mocks.findUnique;
            updateMany: typeof mocks.updateMany;
          };
          ticketStatusHistory: { create: typeof mocks.createHistory };
        }) => Promise<unknown>
      ) =>
        callback({
          ticket: {
            findUnique: mocks.findUnique,
            updateMany: mocks.updateMany,
          },
          ticketStatusHistory: { create: mocks.createHistory },
        })
    ),
  },
}));

const NEW = {
  id: "t1",
  status: TicketStatus.NEW,
  priority: TicketPriority.MEDIUM,
};
const WORK = { ...NEW, status: TicketStatus.IN_PROGRESS };

describe("updateAdminTicket — transakcja i reguły biznesowe", () => {
  beforeEach(() => {
    // Zachowujemy implementację mocka prisma.$transaction.
    vi.clearAllMocks();
    mocks.findUnique
      .mockReset()
      .mockResolvedValueOnce(NEW)
      .mockResolvedValue(WORK);
    mocks.updateMany.mockReset().mockResolvedValue({ count: 1 });
    mocks.createHistory.mockReset().mockResolvedValue({ id: "history-1" });
  });

  it("zapisuje status i historię atomowo", async () => {
    const result = await updateAdminTicket("t1", "admin-1", {
      status: TicketStatus.IN_PROGRESS,
    });
    expect(result.status).toBe(TicketStatus.IN_PROGRESS);
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id: "t1", status: TicketStatus.NEW },
      data: { status: TicketStatus.IN_PROGRESS },
    });
    expect(mocks.createHistory).toHaveBeenCalledWith({
      data: {
        ticketId: "t1",
        oldStatus: TicketStatus.NEW,
        newStatus: TicketStatus.IN_PROGRESS,
        comment: null,
        changedById: "admin-1",
      },
    });
  });

  it("zmiana samego priorytetu nie tworzy historii STATUSU", async () => {
    const result = await updateAdminTicket("t1", "admin-1", {
      priority: TicketPriority.URGENT,
    });
    expect(result).toBeDefined();
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id: "t1", status: TicketStatus.NEW },
      data: { priority: TicketPriority.URGENT },
    });
    expect(mocks.createHistory).not.toHaveBeenCalled();
  });

  it("odrzuca niedozwolone NEW -> RESOLVED", async () => {
    await expect(
      updateAdminTicket("t1", "admin-1", { status: TicketStatus.RESOLVED })
    ).rejects.toMatchObject({ httpStatus: 409 });
    expect(mocks.updateMany).not.toHaveBeenCalled();
    expect(mocks.createHistory).not.toHaveBeenCalled();
  });

  it("ponownie otwiera zgłoszenie RESOLVED do IN_PROGRESS i zapisuje historię", async () => {
    mocks.findUnique
      .mockReset()
      .mockResolvedValueOnce({ ...NEW, status: TicketStatus.RESOLVED })
      .mockResolvedValue(WORK);
    const result = await updateAdminTicket("t1", "admin-1", {
      status: TicketStatus.IN_PROGRESS,
    });
    expect(result.status).toBe(TicketStatus.IN_PROGRESS);
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id: "t1", status: TicketStatus.RESOLVED },
      data: { status: TicketStatus.IN_PROGRESS },
    });
    expect(mocks.createHistory).toHaveBeenCalledWith({
      data: {
        ticketId: "t1",
        oldStatus: TicketStatus.RESOLVED,
        newStatus: TicketStatus.IN_PROGRESS,
        comment: "Ponownie otwarto zgłoszenie",
        changedById: "admin-1",
      },
    });
  });

  it("ponownie otwiera zgłoszenie REJECTED do IN_PROGRESS i zapisuje historię", async () => {
    mocks.findUnique
      .mockReset()
      .mockResolvedValueOnce({ ...NEW, status: TicketStatus.REJECTED })
      .mockResolvedValue(WORK);
    const result = await updateAdminTicket("t1", "admin-1", {
      status: TicketStatus.IN_PROGRESS,
    });
    expect(result.status).toBe(TicketStatus.IN_PROGRESS);
    expect(mocks.createHistory).toHaveBeenCalledWith({
      data: {
        ticketId: "t1",
        oldStatus: TicketStatus.REJECTED,
        newStatus: TicketStatus.IN_PROGRESS,
        comment: "Ponownie otwarto zgłoszenie",
        changedById: "admin-1",
      },
    });
  });

  it("odrzuca niedozwolone RESOLVED -> NEW", async () => {
    mocks.findUnique
      .mockReset()
      .mockResolvedValue({ ...NEW, status: TicketStatus.RESOLVED });
    await expect(
      updateAdminTicket("t1", "admin-1", { status: TicketStatus.NEW })
    ).rejects.toMatchObject({ httpStatus: 409 });
    expect(mocks.updateMany).not.toHaveBeenCalled();
    expect(mocks.createHistory).not.toHaveBeenCalled();
  });

  it("zwraca 404, gdy zgłoszenie nie istnieje", async () => {
    mocks.findUnique.mockReset().mockResolvedValue(null);
    await expect(
      updateAdminTicket("x", "admin-1", { priority: TicketPriority.HIGH })
    ).rejects.toMatchObject({ httpStatus: 404 });
  });

  it("konflikt współbieżnej aktualizacji nie tworzy historii", async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });
    await expect(
      updateAdminTicket("t1", "admin-1", { status: TicketStatus.IN_PROGRESS })
    ).rejects.toMatchObject({ httpStatus: 409 });
    expect(mocks.createHistory).not.toHaveBeenCalled();
  });

  it("powtórzenie statusu i priorytetu nie zapisuje zmian", async () => {
    await updateAdminTicket("t1", "admin-1", {
      status: TicketStatus.NEW,
      priority: TicketPriority.MEDIUM,
    });
    expect(mocks.updateMany).not.toHaveBeenCalled();
    expect(mocks.createHistory).not.toHaveBeenCalled();
  });

  it("dopuszcza odrzucenie zgłoszenia w realizacji", async () => {
    mocks.findUnique
      .mockReset()
      .mockResolvedValueOnce(WORK)
      .mockResolvedValue({
        ...WORK,
        status: TicketStatus.REJECTED,
      });
    await updateAdminTicket("t1", "admin-1", { status: TicketStatus.REJECTED });
    expect(mocks.createHistory).toHaveBeenCalledWith({
      data: {
        ticketId: "t1",
        oldStatus: TicketStatus.IN_PROGRESS,
        newStatus: TicketStatus.REJECTED,
        comment: null,
        changedById: "admin-1",
      },
    });
  });

  it("historia jest wymagana — błąd zapisu przerywa transakcję", async () => {
    mocks.createHistory.mockRejectedValue(new Error("DB error"));
    await expect(
      updateAdminTicket("t1", "admin-1", { status: TicketStatus.IN_PROGRESS })
    ).rejects.toThrow("DB error");
  });
});
