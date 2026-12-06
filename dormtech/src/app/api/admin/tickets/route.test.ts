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

  it("zwraca 200 i liste gdy admin", async () => {
    mockedAuth.mockResolvedValueOnce({
      user: { id: "admin-1", role: "ADMIN" },
    } as unknown as Awaited<ReturnType<typeof auth>>);

    mockedFindMany.mockResolvedValueOnce([
      {
        id: "t1",
        title: "Cieknacy kran",
        status: "NEW",
        reporter: { firstName: "Aleksandra" },
        location: { building: "DS Alfa" },
      },
    ]);

    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.tickets).toHaveLength(1);
    expect(body.tickets[0].title).toBe("Cieknacy kran");
    expect(mockedFindMany).toHaveBeenCalled();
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
});