"use client";

import { useState } from "react";

export type AdminUserItem = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: "RESIDENT" | "ADMIN";
};

const ROLE_LABELS: Record<"RESIDENT" | "ADMIN", string> = {
  RESIDENT: "Mieszkaniec (RESIDENT)",
  ADMIN: "Administrator (ADMIN)",
};

export function UsersRoleManager({
  initialUsers,
}: {
  initialUsers: AdminUserItem[];
}) {
  const [users, setUsers] = useState<AdminUserItem[]>(initialUsers);
  const [selectedRoles, setSelectedRoles] = useState<Record<string, string>>(
    () => Object.fromEntries(initialUsers.map((u) => [u.id, u.role]))
  );
  const [savingId, setSavingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<
    Record<string, { type: "success" | "error"; text: string }>
  >({});

  async function handleSave(user: AdminUserItem) {
    const chosenRole = (selectedRoles[user.id] ?? "").trim();

    if (chosenRole !== "RESIDENT" && chosenRole !== "ADMIN") {
      setFeedback((prev) => ({
        ...prev,
        [user.id]: {
          type: "error",
          text: "Wybierz rolę przed zapisaniem.",
        },
      }));
      return;
    }

    setSavingId(user.id);
    setFeedback((prev) => {
      const next = { ...prev };
      delete next[user.id];
      return next;
    });

    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, role: chosenRole }),
      });

      const data = await res.json();

      if (!res.ok) {
        setFeedback((prev) => ({
          ...prev,
          [user.id]: {
            type: "error",
            text: data.error ?? "Nie udało się zapisać roli.",
          },
        }));
        return;
      }

      setUsers((prev) => prev.map((u) => (u.id === user.id ? data.user : u)));
      setFeedback((prev) => ({
        ...prev,
        [user.id]: {
          type: "success",
          text:
            data.message ??
            "Rola została zmieniona. Dana osoba zobaczy nowe uprawnienia po ponownym logowaniu.",
        },
      }));
    } catch {
      setFeedback((prev) => ({
        ...prev,
        [user.id]: {
          type: "error",
          text: "Błąd połączenia z serwerem. Spróbuj ponownie.",
        },
      }));
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="mt-6 space-y-4">
      {users.map((user) => {
        const msg = feedback[user.id];
        return (
          <div
            key={user.id}
            className="rounded-lg border border-zinc-700 bg-zinc-900 p-5 shadow-sm"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-zinc-100">
                  {user.firstName} {user.lastName}
                </h2>
                <p className="text-sm text-zinc-400">{user.email}</p>
                <p className="mt-1 text-xs text-zinc-300">
                  Obecna rola:{" "}
                  <span className="inline-flex items-center rounded-full border border-zinc-600 bg-zinc-800 px-2.5 py-0.5 font-semibold text-zinc-100">
                    {ROLE_LABELS[user.role]}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={`Rola dla ${user.email}`}
                  value={selectedRoles[user.id] ?? ""}
                  onChange={(e) => {
                    setSelectedRoles((prev) => ({
                      ...prev,
                      [user.id]: e.target.value,
                    }));
                    if (feedback[user.id]?.type === "error") {
                      setFeedback((prev) => {
                        const next = { ...prev };
                        delete next[user.id];
                        return next;
                      });
                    }
                  }}
                  className="rounded-md border border-zinc-600 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">-- Wybierz rolę --</option>
                  <option value="RESIDENT">Mieszkaniec (RESIDENT)</option>
                  <option value="ADMIN">Administrator (ADMIN)</option>
                </select>

                <button
                  type="button"
                  disabled={savingId === user.id}
                  onClick={() => handleSave(user)}
                  className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {savingId === user.id ? "Zapisywanie..." : "Zapisz rolę"}
                </button>
              </div>
            </div>

            {msg && (
              <div
                role={msg.type === "error" ? "alert" : "status"}
                className={`mt-3 rounded-md border px-3 py-2 text-xs font-medium ${
                  msg.type === "success"
                    ? "border-green-700 bg-green-950/60 text-green-300"
                    : "border-red-700 bg-red-950/60 text-red-300"
                }`}
              >
                {msg.text}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
