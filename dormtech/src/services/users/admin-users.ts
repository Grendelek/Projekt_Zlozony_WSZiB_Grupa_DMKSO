import { Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export class UserRoleError extends Error {
  constructor(message: string, public readonly httpStatus: number) {
    super(message);
    this.name = "UserRoleError";
  }
}

// Jedna lista pól dla GET i PATCH. Celowo bez passwordHash.
const userSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  role: true,
  roomNumber: true,
} satisfies Prisma.UserSelect;

export async function listUsersForAdmin() {
  return prisma.user.findMany({
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }, { email: "asc" }],
    select: userSelect,
  });
}

export async function updateUserRole(userId: string, role: Role) {
  try {
    return await prisma.$transaction(
      async (tx: Prisma.TransactionClient) => {
        const current = await tx.user.findUnique({
          where: { id: userId },
          select: userSelect,
        });
        if (!current) {
          throw new UserRoleError("Nie znaleziono użytkownika", 404);
        }

        // Idempotentny PATCH: ta sama rola nie wymaga zapisu.
        if (current.role === role) {
          return current;
        }

        if (current.role === Role.ADMIN && role === Role.RESIDENT) {
          const adminCount = await tx.user.count({
            where: { role: Role.ADMIN },
          });
          if (adminCount <= 1) {
            throw new UserRoleError(
              "Nie można odebrać roli ostatniemu administratorowi",
              409,
            );
          }
        }

        // Warunek na starą rolę zapobiega nadpisaniu równoległej zmiany tego konta.
        const result = await tx.user.updateMany({
          where: { id: userId, role: current.role },
          data: { role },
        });
        if (result.count !== 1) {
          throw new UserRoleError(
            "Użytkownik został zmieniony. Odśwież dane.",
            409,
          );
        }

        const updated = await tx.user.findUnique({
          where: { id: userId },
          select: userSelect,
        });
        if (!updated) {
          throw new UserRoleError("Nie znaleziono użytkownika", 404);
        }
        return updated;
      },
      // Serializable chroni regułę ostatniego administratora
      // także przy równoległych zmianach ról dwóch adminów.
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      throw new UserRoleError(
        "Rola została zmieniona równolegle. Odśwież dane.",
        409,
      );
    }
    throw error;
  }
}



