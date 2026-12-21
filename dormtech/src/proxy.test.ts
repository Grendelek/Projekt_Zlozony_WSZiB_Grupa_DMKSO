import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { config, proxy } from "./proxy";

vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));

const mockedAuth = vi.mocked(auth);

function mockSession(role: "ADMIN" | "RESIDENT" | null) {
  mockedAuth.mockResolvedValue(
    (role ? { user: { id: "user-1", role } } : null) as unknown as Awaited<
      ReturnType<typeof auth>
    >,
  );
}

async function locationPathname(pathname: string) {
  const response = await proxy(
    new NextRequest(new URL(pathname, "http://localhost:3000")),
  );
  const location = response.headers.get("location");

  return location ? new URL(location).pathname : null;
}

describe("proxy", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("chroni finalne trasy UI w matcherze", () => {
    expect(config.matcher).toEqual([
      "/tickets/:path*",
      "/admin/:path*",
      "/login",
      "/register",
      "/dashboard",
    ]);
  });

  it.each([
    { pathname: "/tickets", expected: "/login" },
    { pathname: "/tickets/new", expected: "/login" },
    { pathname: "/tickets/ticket-1", expected: "/login" },
    { pathname: "/admin", expected: "/login" },
    { pathname: "/dashboard", expected: "/login" },
    { pathname: "/login", expected: null },
    { pathname: "/register", expected: null },
  ])(
    "niezalogowany $pathname -> $expected",
    async ({ pathname, expected }) => {
      mockSession(null);

      await expect(locationPathname(pathname)).resolves.toBe(expected);
    },
  );

  it.each([
    { pathname: "/tickets", expected: null },
    { pathname: "/tickets/new", expected: null },
    { pathname: "/tickets/ticket-1", expected: null },
    { pathname: "/admin", expected: "/tickets" },
    { pathname: "/dashboard", expected: "/tickets" },
    { pathname: "/login", expected: "/tickets" },
    { pathname: "/register", expected: "/tickets" },
  ])("mieszkaniec $pathname -> $expected", async ({ pathname, expected }) => {
    mockSession("RESIDENT");

    await expect(locationPathname(pathname)).resolves.toBe(expected);
  });

  it.each([
    { pathname: "/admin", expected: null },
    { pathname: "/tickets", expected: "/admin" },
    { pathname: "/tickets/new", expected: "/admin" },
    { pathname: "/tickets/ticket-1", expected: "/admin" },
    { pathname: "/dashboard", expected: "/admin" },
    { pathname: "/login", expected: "/admin" },
    { pathname: "/register", expected: "/admin" },
  ])("admin $pathname -> $expected", async ({ pathname, expected }) => {
    mockSession("ADMIN");

    await expect(locationPathname(pathname)).resolves.toBe(expected);
  });
});