import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteResidentTicket,
  getResidentTicket,
  ResidentTicketError,
  updateResidentTicket,
} from "./resident-ticket";
import { prisma } from "@/lib/prisma";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    ticket: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
    },
  },
}));

const mockedFindFirst = vi.mocked(prisma.ticket.findFirst);
const mockedFindUnique = vi.mocked(prisma.ticket.findUnique);
const mockedUpdateMany = vi.mocked(prisma.ticket.updateMany);
const mockedDeleteMany = vi.mocked(prisma.ticket.deleteMany);

async function expectError(promise: Promise<unknown>, status: number) {
  const error = await promise.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ResidentTicketError);
  expect((error as ResidentTicketError).httpStatus).toBe(status);
}

describe("getResidentTicket", () => {
  beforeEach(() => vi.resetAllMocks());

  it("zwraca własne zgłoszenie, szukając po ID i właścicielu", async () => {
    mockedFindFirst.mockResolvedValueOnce({ id: "t1", title: "Kran" } as never);
    const ticket = await getResidentTicket("t1", "u1");
    expect(ticket).toEqual({ id: "t1", title: "Kran" });
    expect(mockedFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "t1", reporterId: "u1" } }),
    );
  });

  it("rzuca 404 dla cudzego lub nieistniejącego zgłoszenia", async () => {
    mockedFindFirst.mockResolvedValueOnce(null);
    await expectError(getResidentTicket("t1", "u2"), 404);
  });
});

describe("updateResidentTicket", () => {
  beforeEach(() => vi.resetAllMocks());

  it("zmienia tytuł i opis własnego zgłoszenia NEW", async () => {
    mockedUpdateMany.mockResolvedValueOnce({ count: 1 });
    mockedFindUnique.mockResolvedValueOnce({ id: "t1", title: "Nowy" } as never);

    const ticket = await updateResidentTicket("t1", "u1", {
      title: "  Nowy  ",
      description: "Nowy opis",
    });

    expect(ticket).toEqual({ id: "t1", title: "Nowy" });
    expect(mockedUpdateMany).toHaveBeenCalledWith({
      where: { id: "t1", reporterId: "u1", status: "NEW" },
      data: { title: "Nowy", description: "Nowy opis" },
    });
  });

  it("rzuca 400 dla pustego tytułu i nie zapisuje", async () => {
    await expectError(updateResidentTicket("t1", "u1", { title: "   " }), 400);
    expect(mockedUpdateMany).not.toHaveBeenCalled();
  });

  it("rzuca 400 gdy brak zmian", async () => {
    await expectError(updateResidentTicket("t1", "u1", {}), 400);
    expect(mockedUpdateMany).not.toHaveBeenCalled();
  });

  it("rzuca 404 dla cudzego zgłoszenia", async () => {
    mockedUpdateMany.mockResolvedValueOnce({ count: 0 });
    mockedFindFirst.mockResolvedValueOnce(null);
    await expectError(updateResidentTicket("t1", "u2", { title: "X" }), 404);
  });

  it("rzuca 409 gdy zgłoszenie nie jest już w statusie NEW", async () => {
    mockedUpdateMany.mockResolvedValueOnce({ count: 0 });
    mockedFindFirst.mockResolvedValueOnce({ status: "IN_PROGRESS" } as never);
    await expectError(updateResidentTicket("t1", "u1", { title: "X" }), 409);
  });
});

describe("deleteResidentTicket", () => {
  beforeEach(() => vi.resetAllMocks());

  it("usuwa własne zgłoszenie NEW", async () => {
    mockedDeleteMany.mockResolvedValueOnce({ count: 1 });
    await expect(deleteResidentTicket("t1", "u1")).resolves.toBeUndefined();
    expect(mockedDeleteMany).toHaveBeenCalledWith({
      where: { id: "t1", reporterId: "u1", status: "NEW" },
    });
  });

  it("rzuca 404 dla cudzego zgłoszenia", async () => {
    mockedDeleteMany.mockResolvedValueOnce({ count: 0 });
    mockedFindFirst.mockResolvedValueOnce(null);
    await expectError(deleteResidentTicket("t1", "u2"), 404);
  });

  it("rzuca 409 gdy zgłoszenie nie jest już w statusie NEW", async () => {
    mockedDeleteMany.mockResolvedValueOnce({ count: 0 });
    mockedFindFirst.mockResolvedValueOnce({ status: "RESOLVED" } as never);
    await expectError(deleteResidentTicket("t1", "u1"), 409);
  });
});
