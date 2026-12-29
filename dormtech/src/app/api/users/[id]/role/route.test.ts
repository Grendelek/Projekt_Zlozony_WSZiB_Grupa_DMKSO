import { beforeEach, describe, expect, it, vi } from "vitest";
import { PATCH } from "./route";
import { auth } from "@/auth";
import {
  updateUserRole,
  UserRoleError,
} from "@/services/users/admin-users";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/services/users/admin-users", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/services/users/admin-users")>();
  return { ...actual, updateUserRole: vi.fn() };
});

const mockedAuth = vi.mocked(auth);
const mockedUpdate = vi.mocked(updateUserRole);
const ctx = { params: Promise.resolve({ id: "user-1" }) };
const user = {
  id: "user-1",
  email: "jan@example.com",
  firstName: "Jan",
  lastName: "Kowalski",
  role: "ADMIN",
  roomNumber: "101",
};
const request = (body: unknown) =>
  new Request("http://localhost:3000/api/users/user-1/role", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

function login(role: "ADMIN" | "RESIDENT") {
  mockedAuth.mockResolvedValue({
    user: { id: "session-user", role },
  } as unknown as Awaited<ReturnType<typeof auth>>);
}

describe("PATCH /api/users/[id]/role", () => {
  beforeEach(() => vi.resetAllMocks());

  it("zwraca 401 niezalogowanemu i nie wykonuje zmian", async () => {
    mockedAuth.mockResolvedValue(
      null as unknown as Awaited<ReturnType<typeof auth>>,
    );

    const res = await PATCH(request({ role: "ADMIN" }), ctx);

    expect(res.status).toBe(401);
    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("zwraca 403 mieszkańcowi i nie wykonuje zmian", async () => {
    login("RESIDENT");

    const res = await PATCH(request({ role: "ADMIN" }), ctx);

    expect(res.status).toBe(403);
    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("administrator może zmienić rolę", async () => {
    login("ADMIN");
    mockedUpdate.mockResolvedValue(
      user as Awaited<ReturnType<typeof updateUserRole>>,
    );

    const res = await PATCH(request({ role: "ADMIN" }), ctx);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ user });
    expect(mockedUpdate).toHaveBeenCalledWith("user-1", "ADMIN");
  });

  it("odrzuca nieprawidłową rolę (400)", async () => {
    login("ADMIN");

    const res = await PATCH(request({ role: "TECHNICIAN" }), ctx);

    expect(res.status).toBe(400);
    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("odrzuca puste body, brak roli i nieznane pola (400)", async () => {
    login("ADMIN");

    expect((await PATCH(request({}), ctx)).status).toBe(400);
    expect((await PATCH(request({ email: "jan@example.com" }), ctx)).status).toBe(400);
    expect(
      (await PATCH(request({ role: "ADMIN", email: "jan@example.com" }), ctx)).status,
    ).toBe(400);
    expect((await PATCH(request([]), ctx)).status).toBe(400);
    expect((await PATCH(request(null), ctx)).status).toBe(400);
    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("odrzuca niepoprawny JSON (400)", async () => {
    login("ADMIN");
    const req = new Request("http://localhost:3000/api/users/user-1/role", {
      method: "PATCH",
      body: "{",
    });

    expect((await PATCH(req, ctx)).status).toBe(400);
    expect(mockedUpdate).not.toHaveBeenCalled();
  });

  it("zwraca 404 dla nieistniejącego użytkownika", async () => {
    login("ADMIN");
    mockedUpdate.mockRejectedValue(
      new UserRoleError("Nie znaleziono użytkownika", 404),
    );

    expect((await PATCH(request({ role: "ADMIN" }), ctx)).status).toBe(404);
  });

  it("zwraca 409 dla ostatniego administratora", async () => {
    login("ADMIN");
    mockedUpdate.mockRejectedValue(
      new UserRoleError(
        "Nie można odebrać roli ostatniemu administratorowi",
        409,
      ),
    );

    expect((await PATCH(request({ role: "RESIDENT" }), ctx)).status).toBe(409);
  });

  it("nie ujawnia szczegółów wewnętrznego błędu (500)", async () => {
    login("ADMIN");
    mockedUpdate.mockRejectedValue(new Error("database connection string"));

    const res = await PATCH(request({ role: "ADMIN" }), ctx);

    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "Błąd serwera" });
  });
});



