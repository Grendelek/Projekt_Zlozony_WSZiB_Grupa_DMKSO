import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET } from "./route";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    ticket: {
      findMany: vi.fn(),
    },
  },
}));

const mockedAuth = vi.mocked(auth);
const mockedFindMany = vi.mocked(prisma.ticket.findMany);

describe("GET /api/admin/tickets", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("zwraca 200 i liste gdy admin, z wymaganymi polami i sortowaniem", async () => {
    mockedAuth.mockResolvedValueOnce({
      user: { id: "admin-1", role: "ADMIN" },
    } as unknown as Awaited<ReturnType<typeof auth>>);

    mockedFindMany.mockResolvedValueOnce([
      {
        id: "t1",
        title: "Cieknacy kran",
        description: "Kapanie",
        category: "PLUMBING",
        status: "NEW",
        priority: "HIGH",
        createdAt: "2026-11-25T22:02:42.231Z",
        updatedAt: "2026-11-25T22:02:42.231Z",
        reporterId: "r1",
        assigneeId: null,
        locationId: "l1",
        reporter: { firstName: "Aleksandra", lastName: "Nowak", email: "ola.nowak@dormtech.pl" },
        location: { building: "DS Alfa", floor: 2, roomOrArea: "Pokoj 214" },
        assignee: null,
      },
    ]);

    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.tickets).toHaveLength(1);
    expect(body.tickets[0].title).toBe("Cieknacy kran");
    expect(body.tickets[0]).toHaveProperty("id");
    expect(body.tickets[0]).toHaveProperty("title");
    expect(body.tickets[0]).toHaveProperty("status");
    expect(body.tickets[0]).toHaveProperty("priority");
    expect(body.tickets[0]).toHaveProperty("category");
    expect(body.tickets[0]).toHaveProperty("reporter");
    expect(body.tickets[0]).toHaveProperty("location");
    expect(mockedFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: { createdAt: "desc" } })
    );
  });

  it("zwraca 403 gdy mieszkaniec", async () => {
    mockedAuth.mockResolvedValueOnce({
      user: { id: "res-1", role: "RESIDENT" },
    } as unknown as Awaited<ReturnType<typeof auth>>);

    const res = await GET();
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body).toEqual({ error: "Brak uprawnień" });
    expect(mockedFindMany).not.toHaveBeenCalled();
  });

  it("zwraca 401 gdy niezalogowany", async () => {
    mockedAuth.mockResolvedValueOnce(null as unknown as Awaited<ReturnType<typeof auth>>);

    const res = await GET();
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body).toEqual({ error: "Nie zalogowano" });
    expect(mockedFindMany).not.toHaveBeenCalled();
  });

  it("zwraca 500 gdy baza rzuci blad", async () => {
    mockedAuth.mockResolvedValueOnce({
      user: { id: "admin-1", role: "ADMIN" },
    } as unknown as Awaited<ReturnType<typeof auth>>);

    mockedFindMany.mockRejectedValueOnce(new Error("DB down"));

    const res = await GET();
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body).toEqual({ error: "Błąd serwera" });
  });
});