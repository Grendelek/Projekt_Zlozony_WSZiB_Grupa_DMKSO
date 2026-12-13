import { describe, it, expect, vi, beforeEach } from "vitest";
import { createResidentTicket } from "./create-resident-ticket";
import { prisma } from "@/lib/prisma";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    location: { findUnique: vi.fn() },
    $transaction: vi.fn(),
  },
}));

const mockedFindUnique = vi.mocked(prisma.location.findUnique);
const mockedTransaction = vi.mocked(prisma.$transaction);

describe("createResidentTicket", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rzuca 400 gdy brak tytułu", async () => {
    await expect(
      createResidentTicket("u1", {
        title: "  ",
        description: "opis",
        category: "PLUMBING",
        locationId: "loc1",
      }),
    ).rejects.toMatchObject({ httpStatus: 400, message: "Tytuł jest wymagany" });
  });

  it("rzuca 400 gdy zła kategoria", async () => {
    await expect(
      createResidentTicket("u1", {
        title: "Kran",
        description: "cieknie",
        category: "XYZ",
        locationId: "loc1",
      }),
    ).rejects.toMatchObject({ httpStatus: 400, message: "Nieprawidłowa kategoria" });
  });

  it("rzuca 400 gdy lokalizacja nie istnieje", async () => {
    mockedFindUnique.mockResolvedValueOnce(null);

    await expect(
      createResidentTicket("u1", {
        title: "Kran",
        description: "cieknie",
        category: "PLUMBING",
        locationId: "brak",
      }),
    ).rejects.toMatchObject({
      httpStatus: 400,
      message: "Nie znaleziono lokalizacji",
    });
  });

  it("tworzy zgłoszenie gdy dane OK", async () => {
    mockedFindUnique.mockResolvedValueOnce({
      id: "loc1",
      building: "DS Alfa",
      floor: 2,
      roomOrArea: "214",
      description: null,
      createdAt: new Date(),
    });

    const created = {
      id: "t1",
      title: "Kran",
      status: "NEW",
      reporterId: "u1",
      locationId: "loc1",
    };

    mockedTransaction.mockImplementationOnce(
      async (fn: (tx: never) => Promise<typeof created>) =>
        fn({
          ticket: { create: vi.fn().mockResolvedValue(created) },
          ticketStatusHistory: { create: vi.fn().mockResolvedValue({}) },
        } as never),
    );

    const result = await createResidentTicket("u1", {
      title: "Kran",
      description: "cieknie",
      category: "PLUMBING",
      locationId: "loc1",
    });

    expect(result).toEqual(created);
  });
});
