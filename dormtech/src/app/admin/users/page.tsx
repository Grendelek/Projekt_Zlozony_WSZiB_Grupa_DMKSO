import Link from "next/link";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { LogoutButton } from "@/components/logout-button";
import { AdminUserItem, UsersRoleManager } from "./users-role-manager";

export default async function AdminUsersPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.role !== Role.ADMIN) {
    return (
      <main className="mx-auto max-w-4xl p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-zinc-100">Brak uprawnień</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Ten widok jest tylko dla administratora. Zalogowano jako:{" "}
          <strong>{session.user.email}</strong>
        </p>
        <Link
          href="/dashboard"
          className="mt-4 inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Wróć do panelu
        </Link>
      </main>
    );
  }

  const users: AdminUserItem[] = await prisma.user.findMany({
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }, { email: "asc" }],
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
    },
  });

  return (
    <main className="mx-auto max-w-4xl p-6 sm:p-8">
      <div className="flex flex-col gap-4 border-b border-zinc-700 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/admin"
            className="text-sm font-medium text-blue-400 hover:text-blue-300"
          >
            &larr; Powrót do kolejki zgłoszeń
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-zinc-100">
            Użytkownicy i role
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Zalogowano jako: <strong>{session.user.email}</strong> (
            {session.user.role}) · Kont: {users.length}
          </p>
        </div>
        <LogoutButton />
      </div>

      <UsersRoleManager initialUsers={users} />
    </main>
  );
}
