import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE, GET, PATCH } from "./route";
import { auth } from "@/auth";
import {
  deleteResidentTicket,
  getResidentTicket,
  ResidentTicketError,
  updateResidentTicket,
} from "@/services/tickets/resident-ticket";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/services/tickets/resident-ticket", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/tickets/resident-ticket")>();
  return {
    ...actual,
    getResidentTicket: vi.fn(),
    updateResidentTicket: vi.fn(),
    deleteResidentTicket: vi.fn(),
  };
});

const mockedAuth = vi.mocked(auth);
const mockedGet = vi.mocked(getResidentTicket);
const mockedUpdate = vi.mocked(updateResidentTicket);
const mockedDelete = vi.mocked(deleteResidentTicket);

const ctx = { params: Promise.resolve({ id: "t1" }) };
const url = "http://localhost:3000/api/tickets/t1";
const patchRequest = (body: unknown) =>
  new Request(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

function login(role: "RESIDENT" | "ADMIN") {
  mockedAuth.mockResolvedValue({ user: { id: "u1", role } } as never);
}

describe("GET /api/tickets/[id]", () => {
  beforeEach(() => vi.resetAllMocks());

  it("401 gdy niezalogowany", async () => {
    mockedAuth.mockResolvedValue(null as never);
    expect((await GET(new Request(url), ctx)).status).toBe(401);
    expect(mockedGet).not.toHaveBeenCalled();
  });

  it("403 gdy admin", async () => {
    login("ADMIN");
    expect((await GET(new Request(url), ctx)).status).toBe(403);
    expect(mockedGet).not.toHaveBeenCalled();
  });

  it("200 i szczegóły własnego zgłoszenia", async () => {
    login("RESIDENT");
    mockedGet.mockResolvedValue({ id: "t1", title: "Kran" } as never);
    const res = await GET(new Request(url), ctx);
    expect(res.status).toBe(200);
    expect((await res.json()).ticket.id).toBe("t1");
    expect(mockedGet).toHaveBeenCalledWith("t1", "u1");
  });

  it("404 dla cudzego zgłoszenia", async () => {
    login("RESIDENT");
    mockedGet.mockRejectedValue(new ResidentTicketError("Nie znaleziono zgłoszenia", 404));
    expect((await GET(new Request(url), ctx)).status).toBe(404);
  });

  it("500 przy nieoczekiwanym błędzie", async () => {
    login("RESIDENT");
    mockedGet.mockRejectedValue(new Error("DB down"));
    const res = await GET(new Request(url), ctx);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "Błąd serwera" });
  });
});

describe("PATCH /api/tickets/[id]", () => {
  beforeEach(() => vi.resetAllMocks());

  it("401 gdy niezalogowany", async () => {
    mockedAuth.mockResolvedValue(null as never);
    expect((await PATCH(patchRequest({ title: "X" }), ctx)).status).toBe(401);
    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("403 gdy admin", async () => {
    login("ADMIN");
    expect((await PATCH(patchRequest({ title: "X" }), ctx)).status).toBe(403);
    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("200 po zmianie tytułu i opisu", async () => {
    login("RESIDENT");
    mockedUpdate.mockResolvedValue({ id: "t1", title: "Nowy" } as never);
    const res = await PATCH(patchRequest({ title: "Nowy", description: "Opis" }), ctx);
    expect(res.status).toBe(200);
    expect(mockedUpdate).toHaveBeenCalledWith("t1", "u1", { title: "Nowy", description: "Opis" });
  });

  it("400 dla niedozwolonych pól (status, właściciel)", async () => {
    login("RESIDENT");
    expect((await PATCH(patchRequest({ status: "RESOLVED" }), ctx)).status).toBe(400);
    expect((await PATCH(patchRequest({ title: "X", reporterId: "u2" }), ctx)).status).toBe(400);
    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("400 dla pustego body, złego typu i niepoprawnego JSON", async () => {
    login("RESIDENT");
    expect((await PATCH(patchRequest({}), ctx)).status).toBe(400);
    expect((await PATCH(patchRequest({ title: 123 }), ctx)).status).toBe(400);
    expect((await PATCH(patchRequest(null), ctx)).status).toBe(400);
    expect((await PATCH(patchRequest("{zly json"), ctx)).status).toBe(400);
    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("404 dla cudzego i 409 dla zgłoszenia nie w statusie NEW", async () => {
    login("RESIDENT");
    mockedUpdate.mockRejectedValueOnce(new ResidentTicketError("Nie znaleziono zgłoszenia", 404));
    expect((await PATCH(patchRequest({ title: "X" }), ctx)).status).toBe(404);
    mockedUpdate.mockRejectedValueOnce(new ResidentTicketError("Tylko NEW", 409));
    expect((await PATCH(patchRequest({ title: "X" }), ctx)).status).toBe(409);
  });
});

describe("DELETE /api/tickets/[id]", () => {
  beforeEach(() => vi.resetAllMocks());

  it("401 gdy niezalogowany", async () => {
    mockedAuth.mockResolvedValue(null as never);
    expect((await DELETE(new Request(url, { method: "DELETE" }), ctx)).status).toBe(401);
    expect(mockedDelete).not.toHaveBeenCalled();
  });

  it("403 gdy admin", async () => {
    login("ADMIN");
    expect((await DELETE(new Request(url, { method: "DELETE" }), ctx)).status).toBe(403);
    expect(mockedDelete).not.toHaveBeenCalled();
  });

  it("204 po usunięciu własnego zgłoszenia NEW", async () => {
    login("RESIDENT");
    mockedDelete.mockResolvedValue(undefined);
    const res = await DELETE(new Request(url, { method: "DELETE" }), ctx);
    expect(res.status).toBe(204);
    expect(mockedDelete).toHaveBeenCalledWith("t1", "u1");
  });

  it("404 dla cudzego i 409 dla zgłoszenia nie w statusie NEW", async () => {
    login("RESIDENT");
    mockedDelete.mockRejectedValueOnce(new ResidentTicketError("Nie znaleziono zgłoszenia", 404));
    expect((await DELETE(new Request(url, { method: "DELETE" }), ctx)).status).toBe(404);
    mockedDelete.mockRejectedValueOnce(new ResidentTicketError("Tylko NEW", 409));
    expect((await DELETE(new Request(url, { method: "DELETE" }), ctx)).status).toBe(409);
  });
});
