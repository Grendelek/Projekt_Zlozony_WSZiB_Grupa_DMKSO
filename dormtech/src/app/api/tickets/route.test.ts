import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET, POST } from "./route";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { createResidentTicket } from "@/services/tickets/create-resident-ticket";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: { ticket: { findMany: vi.fn() } },
}));
vi.mock("@/services/tickets/create-resident-ticket", () => ({
  createResidentTicket: vi.fn(),
  TicketCreateError: class TicketCreateError extends Error {
    constructor(message: string, public httpStatus: number) {
      super(message);
    }
  },
}));

const mockedAuth = vi.mocked(auth);
const mockedFindMany = vi.mocked(prisma.ticket.findMany);
const mockedCreate = vi.mocked(createResidentTicket);

describe("GET /api/tickets", () => {
  beforeEach(() => vi.clearAllMocks());

  it("401 gdy niezalogowany", async () => {
    mockedAuth.mockResolvedValueOnce(null as never);
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("403 gdy admin", async () => {
    mockedAuth.mockResolvedValueOnce({
      user: { id: "a1", role: "ADMIN" },
    } as never);
    const res = await GET();
    expect(res.status).toBe(403);
    expect(mockedFindMany).not.toHaveBeenCalled();
  });

  it("200 tylko własne gdy RESIDENT", async () => {
    mockedAuth.mockResolvedValueOnce({
      user: { id: "r1", role: "RESIDENT" },
    } as never);
    mockedFindMany.mockResolvedValueOnce([{ id: "t1", title: "Kran" }] as never);

    const res = await GET();
    expect(res.status).toBe(200);
    expect(mockedFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { reporterId: "r1" } }),
    );
  });
});

describe("POST /api/tickets", () => {
  beforeEach(() => vi.clearAllMocks());

  it("201 gdy RESIDENT i create OK", async () => {
    mockedAuth.mockResolvedValueOnce({
      user: { id: "r1", role: "RESIDENT" },
    } as never);
    mockedCreate.mockResolvedValueOnce({ id: "t1", title: "Kran" } as never);

    const req = new Request("http://localhost/api/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Kran",
        description: "cieknie",
        category: "PLUMBING",
        locationId: "loc1",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    expect(mockedCreate).toHaveBeenCalledWith(
      "r1",
      expect.objectContaining({ title: "Kran", locationId: "loc1" }),
    );
  });

  it("403 gdy ADMIN", async () => {
    mockedAuth.mockResolvedValueOnce({
      user: { id: "a1", role: "ADMIN" },
    } as never);

    const req = new Request("http://localhost/api/tickets", {
      method: "POST",
      body: JSON.stringify({ title: "x" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(403);
    expect(mockedCreate).not.toHaveBeenCalled();
  });
});