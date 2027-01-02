import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";
import { auth } from "@/auth";
import { listUsersForAdmin } from "@/services/users/admin-users";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/services/users/admin-users", () => ({
  listUsersForAdmin: vi.fn(),
}));

const mockedAuth = vi.mocked(auth);
const mockedList = vi.mocked(listUsersForAdmin);
const users = [
  {
    id: "admin-1",
    email: "admin@example.com",
    firstName: "Anna",
    lastName: "Admin",
    role: "ADMIN",
    roomNumber: null,
  },
  {
    id: "user-1",
    email: "jan@example.com",
    firstName: "Jan",
    lastName: "Kowalski",
    role: "RESIDENT",
    roomNumber: "101",
  },
];

function login(role: "ADMIN" | "RESIDENT") {
  mockedAuth.mockResolvedValue({
    user: { id: "session-user", role },
  } as unknown as Awaited<ReturnType<typeof auth>>);
}

describe("GET /api/users", () => {
  beforeEach(() => vi.resetAllMocks());

  it("zwraca 401 niezalogowanemu i nie pobiera listy", async () => {
    mockedAuth.mockResolvedValue(
      null as unknown as Awaited<ReturnType<typeof auth>>,
    );

    const res = await GET();

    expect(res.status).toBe(401);
    expect(mockedList).not.toHaveBeenCalled();
  });

  it("zwraca 403 mieszkańcowi i nie pobiera listy", async () => {
    login("RESIDENT");

    const res = await GET();

    expect(res.status).toBe(403);
    expect(mockedList).not.toHaveBeenCalled();
  });

  it("administrator dostaje listę użytkowników", async () => {
    login("ADMIN");
    mockedList.mockResolvedValue(
      users as Awaited<ReturnType<typeof listUsersForAdmin>>,
    );

    const res = await GET();

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ users });
    expect(mockedList).toHaveBeenCalledTimes(1);
  });

  it("nie ujawnia szczegółów wewnętrznego błędu (500)", async () => {
    login("ADMIN");
    mockedList.mockRejectedValue(new Error("database connection string"));

    const res = await GET();

    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "Błąd serwera" });
  });
});



