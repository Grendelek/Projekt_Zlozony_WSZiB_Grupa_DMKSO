import { beforeEach, describe, expect, it, vi } from "vitest";
import { Prisma, Role } from "@prisma/client";
import { listUsersForAdmin, updateUserRole } from "./admin-users";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  findUnique: vi.fn(),
  count: vi.fn(),
  updateMany: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findMany: mocks.findMany },
    $transaction: mocks.transaction,
  },
}));

const resident = {
  id: "user-1",
  email: "jan@example.com",
  firstName: "Jan",
  lastName: "Kowalski",
  role: Role.RESIDENT,
  roomNumber: "101",
};
const admin = {
  ...resident,
  id: "admin-1",
  email: "admin@example.com",
  role: Role.ADMIN,
};

describe("admin-users", () => {
  beforeEach(() => {
    mocks.findMany.mockReset();
    mocks.findUnique.mockReset();
    mocks.count.mockReset();
    mocks.updateMany.mockReset().mockResolvedValue({ count: 1 });
    mocks.transaction.mockReset().mockImplementation(
      async (
        callback: (tx: {
          user: {
            findUnique: typeof mocks.findUnique;
            count: typeof mocks.count;
            updateMany: typeof mocks.updateMany;
          };
        }) => Promise<unknown>,
      ) =>
        callback({
          user: {
            findUnique: mocks.findUnique,
            count: mocks.count,
            updateMany: mocks.updateMany,
          },
        }),
    );
  });

  it("listuje użytkowników bez passwordHash", async () => {
    mocks.findMany.mockResolvedValue([admin, resident]);

    await expect(listUsersForAdmin()).resolves.toEqual([admin, resident]);
    expect(mocks.findMany).toHaveBeenCalledWith({
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }, { email: "asc" }],
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        roomNumber: true,
      },
    });
  });

  it("administrator może awansować mieszkańca", async () => {
    mocks.findUnique
      .mockResolvedValueOnce(resident)
      .mockResolvedValueOnce({ ...resident, role: Role.ADMIN });

    const result = await updateUserRole("user-1", Role.ADMIN);

    expect(result.role).toBe(Role.ADMIN);
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id: "user-1", role: Role.RESIDENT },
      data: { role: Role.ADMIN },
    });
    expect(mocks.count).not.toHaveBeenCalled();
    expect(mocks.transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });
  });

  it("można zdegradować admina, gdy istnieje drugi admin", async () => {
    mocks.findUnique
      .mockResolvedValueOnce(admin)
      .mockResolvedValueOnce({ ...admin, role: Role.RESIDENT });
    mocks.count.mockResolvedValue(2);

    const result = await updateUserRole("admin-1", Role.RESIDENT);

    expect(result.role).toBe(Role.RESIDENT);
    expect(mocks.count).toHaveBeenCalledWith({
      where: { role: Role.ADMIN },
    });
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id: "admin-1", role: Role.ADMIN },
      data: { role: Role.RESIDENT },
    });
  });

  it("nie pozwala odebrać roli ostatniemu administratorowi", async () => {
    mocks.findUnique.mockResolvedValue(admin);
    mocks.count.mockResolvedValue(1);

    await expect(updateUserRole("admin-1", Role.RESIDENT)).rejects.toMatchObject({
      httpStatus: 409,
      message: "Nie można odebrać roli ostatniemu administratorowi",
    });
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("zwraca 404 dla nieistniejącego użytkownika", async () => {
    mocks.findUnique.mockResolvedValue(null);

    await expect(updateUserRole("brak", Role.ADMIN)).rejects.toMatchObject({
      httpStatus: 404,
    });
    expect(mocks.count).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("ta sama rola nie zapisuje zmiany", async () => {
    mocks.findUnique.mockResolvedValue(resident);

    await expect(updateUserRole("user-1", Role.RESIDENT)).resolves.toEqual(resident);
    expect(mocks.count).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("konflikt równoległej zmiany zwraca 409", async () => {
    mocks.findUnique.mockResolvedValue(resident);
    mocks.updateMany.mockResolvedValue({ count: 0 });

    await expect(updateUserRole("user-1", Role.ADMIN)).rejects.toMatchObject({
      httpStatus: 409,
    });
    expect(mocks.findUnique).toHaveBeenCalledTimes(1);
  });

  it("konflikt serializacji transakcji zwraca 409", async () => {
    mocks.transaction.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError("Transaction failed", {
        code: "P2034",
        clientVersion: "test",
      }),
    );

    await expect(updateUserRole("user-1", Role.ADMIN)).rejects.toMatchObject({
      httpStatus: 409,
    });
  });
});




