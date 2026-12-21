import { beforeEach, describe, expect, it, vi } from "vitest";
import { PATCH } from "./route";
import { auth } from "@/auth";
import { TicketUpdateError, updateAdminTicket } from "@/services/tickets/update-admin-ticket";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/services/tickets/update-admin-ticket", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/tickets/update-admin-ticket")>();
  return { ...actual, updateAdminTicket: vi.fn() };
});

const mockedAuth = vi.mocked(auth);
const mockedUpdate = vi.mocked(updateAdminTicket);
const ctx = { params: Promise.resolve({ id: "ticket-1" }) };
const request = (body: unknown) => new Request("http://localhost:3000/api/admin/tickets/ticket-1", {
  method: "PATCH",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

function login(role: "ADMIN" | "RESIDENT") {
  mockedAuth.mockResolvedValue({
    user: { id: "user-1", role },
  } as unknown as Awaited<ReturnType<typeof auth>>);
}

describe("PATCH /api/admin/tickets/[id]", () => {
  beforeEach(() => vi.resetAllMocks());

  it("zwraca 401 niezalogowanemu i nie wykonuje zmian", async () => {
    mockedAuth.mockResolvedValue(null as unknown as Awaited<ReturnType<typeof auth>>);
    const res = await PATCH(request({ status: "IN_PROGRESS" }), ctx);
    expect(res.status).toBe(401);
    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("zwraca 403 mieszkańcowi i nie wykonuje zmian", async () => {
    login("RESIDENT");
    const res = await PATCH(request({ priority: "HIGH" }), ctx);
    expect(res.status).toBe(403);
    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("administrator może zmienić status i priorytet", async () => {
    login("ADMIN");
    mockedUpdate.mockResolvedValue({ id: "ticket-1", status: "IN_PROGRESS", priority: "URGENT" } as Awaited<ReturnType<typeof updateAdminTicket>>);
    const res = await PATCH(request({ status: "IN_PROGRESS", priority: "URGENT" }), ctx);
    expect(res.status).toBe(200);
    expect((await res.json()).ticket.status).toBe("IN_PROGRESS");
    expect(mockedUpdate).toHaveBeenCalledWith("ticket-1", "user-1", {
      status: "IN_PROGRESS", priority: "URGENT",
    });
  });

  it("odrzuca nieprawidłowy status i priorytet (400)", async () => {
    login("ADMIN");
    expect((await PATCH(request({ status: "INVALID" }), ctx)).status).toBe(400);
    expect((await PATCH(request({ priority: "CRITICAL" }), ctx)).status).toBe(400);
    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("odrzuca puste body i nieznane pola (400)", async () => {
    login("ADMIN");
    expect((await PATCH(request({}), ctx)).status).toBe(400);
    expect((await PATCH(request({ reporterId: "hacker" }), ctx)).status).toBe(400);
    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("odrzuca niepoprawny JSON (400)", async () => {
    login("ADMIN");
    const req = new Request("http://localhost:3000/api/admin/tickets/ticket-1", { method: "PATCH", body: "{" });
    expect((await PATCH(req, ctx)).status).toBe(400);
  });

  it("zwraca 404 dla nieistniejącego zgłoszenia", async () => {
    login("ADMIN");
    mockedUpdate.mockRejectedValue(new TicketUpdateError("Nie znaleziono zgłoszenia", 404));
    expect((await PATCH(request({ status: "IN_PROGRESS" }), ctx)).status).toBe(404);
  });

  it("zwraca 409 dla niedozwolonej zmiany statusu", async () => {
    login("ADMIN");
    mockedUpdate.mockRejectedValue(new TicketUpdateError("Niedozwolona zmiana statusu", 409));
    expect((await PATCH(request({ status: "NEW" }), ctx)).status).toBe(409);
  });

  it("nie ujawnia szczegółów wewnętrznego błędu (500)", async () => {
    login("ADMIN");
    mockedUpdate.mockRejectedValue(new Error("prisma connection string"));
    const res = await PATCH(request({ priority: "HIGH" }), ctx);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "Błąd serwera" });
  });
});
