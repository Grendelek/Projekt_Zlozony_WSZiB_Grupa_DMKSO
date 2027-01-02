import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    location: {
      findMany: vi.fn(),
    },
  },
}));

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { GET } from "./route";

const mockedAuth = vi.mocked(auth);
const mockedFindMany = vi.mocked(prisma.location.findMany);

const location = {
  id: "loc1",
  building: "DS Alfa",
  floor: 2,
  roomOrArea: "Pokój 214",
  description: null,
};

describe("GET /api/locations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function mockResidentSession() {
    mockedAuth.mockResolvedValueOnce({
      user: { id: "u1", role: "RESIDENT" },
    } as never);
  }

  it("401 gdy niezalogowany", async () => {
    mockedAuth.mockResolvedValueOnce(null as never);

    const res = await GET(new Request("http://localhost/api/locations"));

    expect(res.status).toBe(401);
    expect(mockedFindMany).not.toHaveBeenCalled();
  });

  it("200 bez query zwraca wszystkie lokalizacje", async () => {
    mockResidentSession();
    mockedFindMany.mockResolvedValueOnce([location] as never);

    const res = await GET(new Request("http://localhost/api/locations"));

    expect(res.status).toBe(200);
    expect(mockedFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: {} }),
    );
    const body = await res.json();
    expect(body).toEqual({ locations: [location] });
  });

  it("200 filtruje po building i floor", async () => {
    mockResidentSession();
    mockedFindMany.mockResolvedValueOnce([location] as never);

    const res = await GET(
      new Request(
        "http://localhost/api/locations?building=DS%20Alfa&floor=2",
      ),
    );

    expect(res.status).toBe(200);
    expect(mockedFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { building: "DS Alfa", floor: 2 },
      }),
    );
  });

  it("200 filtruje po samym building", async () => {
    mockResidentSession();
    mockedFindMany.mockResolvedValueOnce([] as never);

    const res = await GET(
      new Request("http://localhost/api/locations?building=DS%20Beta"),
    );

    expect(res.status).toBe(200);
    expect(mockedFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { building: "DS Beta" } }),
    );
  });

  it("200 filtruje po floor równym 0", async () => {
    mockResidentSession();
    mockedFindMany.mockResolvedValueOnce([] as never);

    const res = await GET(
      new Request("http://localhost/api/locations?floor=0"),
    );

    expect(res.status).toBe(200);
    expect(mockedFindMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { floor: 0 } }),
    );
  });

  it("400 gdy floor nie jest liczbą całkowitą", async () => {
    mockResidentSession();

    const res = await GET(
      new Request("http://localhost/api/locations?floor=abc"),
    );

    expect(res.status).toBe(400);
    expect(mockedFindMany).not.toHaveBeenCalled();
  });
});