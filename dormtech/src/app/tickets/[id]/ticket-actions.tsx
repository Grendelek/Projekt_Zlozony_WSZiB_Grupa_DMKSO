"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  id: string;
  title: string;
  description: string;
  editable: boolean;
};

type Mode = "view" | "edit" | "confirmDelete";

const inputClass =
  "mt-1 block w-full rounded-md border border-zinc-600 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 shadow-sm focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600";
const secondaryButton =
  "rounded-md border border-zinc-600 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-100 hover:bg-zinc-800 disabled:opacity-50 transition-colors cursor-pointer";
const primaryButton =
  "rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors cursor-pointer";
const dangerButton =
  "rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 transition-colors cursor-pointer";

export function TicketActions({ id, title, description, editable }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("view");
  const [newTitle, setNewTitle] = useState(title);
  const [newDescription, setNewDescription] = useState(description);
  const [errors, setErrors] = useState<{ title?: string; description?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function startEdit() {
    setNewTitle(title);
    setNewDescription(description);
    setErrors({});
    setServerError(null);
    setMode("edit");
  }

  async function handleError(res: Response) {
    const data = await res.json().catch(() => null);
    setServerError(data?.error ?? "Coś poszło nie tak. Spróbuj ponownie.");
    // admin zmienił status w międzyczasie
    if (res.status === 409) {
      setMode("view");
      router.refresh();
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);

    const nextErrors = {
      title: newTitle.trim() ? undefined : "Tytuł zgłoszenia jest wymagany.",
      description: newDescription.trim() ? undefined : "Opis usterki jest wymagany.",
    };
    setErrors(nextErrors);
    if (nextErrors.title || nextErrors.description) return;

    setPending(true);
    try {
      const res = await fetch(`/api/tickets/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle, description: newDescription }),
      });
      if (!res.ok) return await handleError(res);
      setMode("view");
      router.refresh();
    } catch {
      setServerError("Błąd sieci. Spróbuj ponownie.");
    } finally {
      setPending(false);
    }
  }

  async function handleDelete() {
    setServerError(null);
    setPending(true);
    try {
      const res = await fetch(`/api/tickets/${id}`, { method: "DELETE" });
      if (!res.ok) return await handleError(res);
      router.push("/tickets");
      router.refresh();
    } catch {
      setServerError("Błąd sieci. Spróbuj ponownie.");
    } finally {
      setPending(false);
    }
  }

  const alert = serverError && (
    <p
      role="alert"
      className="mt-4 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {serverError}
    </p>
  );

  if (editable && mode === "edit") {
    return (
      <form onSubmit={handleSave} noValidate className="mt-4 space-y-4">
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-800">
            Tytuł zgłoszenia
          </label>
          <input
            id="title"
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className={inputClass}
          />
          {errors.title && (
            <p className="mt-1 text-xs font-medium text-red-600">{errors.title}</p>
          )}
        </div>
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-800">
            Opis usterki
          </label>
          <textarea
            id="description"
            rows={4}
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            className={inputClass}
          />
          {errors.description && (
            <p className="mt-1 text-xs font-medium text-red-600">{errors.description}</p>
          )}
        </div>
        {alert}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setMode("view")}
            disabled={pending}
            className={secondaryButton}
          >
            Anuluj
          </button>
          <button type="submit" disabled={pending} className={primaryButton}>
            {pending ? "Zapisywanie..." : "Zapisz zmiany"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="mt-2">
      <h2 className="text-lg font-semibold text-zinc-100">{title}</h2>
      <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-300">{description}</p>
      {alert}

      {!editable && (
        <p className="mt-4 text-sm text-gray-500">
          Zgłoszenie można edytować i usunąć tylko w statusie „Nowe”.
        </p>
      )}

      {editable && mode === "view" && (
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={startEdit} className={secondaryButton}>
            Edytuj
          </button>
          <button
            type="button"
            onClick={() => {
              setServerError(null);
              setMode("confirmDelete");
            }}
            className={dangerButton}
          >
            Usuń
          </button>
        </div>
      )}

      {editable && mode === "confirmDelete" && (
        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          <span className="text-sm text-gray-700">
            Na pewno usunąć? Tego nie da się cofnąć.
          </span>
          <button
            type="button"
            onClick={() => setMode("view")}
            disabled={pending}
            className={secondaryButton}
          >
            Anuluj
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={pending}
            className={dangerButton}
          >
            {pending ? "Usuwanie..." : "Tak, usuń"}
          </button>
        </div>
      )}
    </div>
  );
}
