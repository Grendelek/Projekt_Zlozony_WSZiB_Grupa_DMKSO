"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type LocationItem = {
  id: string;
  building: string;
  floor: number;
  roomOrArea: string;
  description: string | null;
};

const CATEGORY_OPTIONS = [
  { value: "PLUMBING", label: "Hydraulika" },
  { value: "ELECTRICAL", label: "Elektryka" },
  { value: "INTERNET", label: "Internet / Sieć" },
  { value: "FURNITURE", label: "Meble / Wyposażenie" },
  { value: "CLEANING", label: "Czystość / Porządek" },
  { value: "OTHER", label: "Inne" },
] as const;

type FormErrors = {
  title?: string;
  category?: string;
  locationId?: string;
  description?: string;
};

export function NewTicketForm() {
  const router = useRouter();

  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(true);
  const [locationsError, setLocationsError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [selectedBuilding, setSelectedBuilding] = useState("");
  const [selectedFloor, setSelectedFloor] = useState("");
  const [locationId, setLocationId] = useState("");
  const [description, setDescription] = useState("");

  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function fetchLocations() {
      try {
        const res = await fetch("/api/locations");
        const data = await res.json();
        if (!res.ok) {
          setLocationsError(data.error ?? "Nie udało się pobrać lokalizacji");
          return;
        }
        setLocations(data.locations ?? []);
      } catch {
        setLocationsError("Błąd połączenia podczas pobierania lokalizacji");
      } finally {
        setLoadingLocations(false);
      }
    }

    fetchLocations();
  }, []);

  // Unikalna lista budynków
  const buildings = useMemo(() => {
    return Array.from(new Set(locations.map((l) => l.building))).sort();
  }, [locations]);

  // Unikalna lista pięter dla wybranego budynku
  const floors = useMemo(() => {
    if (!selectedBuilding) return [];
    return Array.from(
      new Set(
        locations
          .filter((l) => l.building === selectedBuilding)
          .map((l) => l.floor)
      )
    ).sort((a, b) => a - b);
  }, [locations, selectedBuilding]);

  // Lista pokoi / części wspólnych dla wybranego budynku i piętra
  const rooms = useMemo(() => {
    if (!selectedBuilding || selectedFloor === "") return [];
    const floorNum = Number(selectedFloor);
    return locations.filter(
      (l) => l.building === selectedBuilding && l.floor === floorNum
    );
  }, [locations, selectedBuilding, selectedFloor]);

  function handleBuildingChange(value: string) {
    setSelectedBuilding(value);
    setSelectedFloor("");
    setLocationId("");
    if (errors.locationId) {
      setErrors((prev) => ({ ...prev, locationId: undefined }));
    }
  }

  function handleFloorChange(value: string) {
    setSelectedFloor(value);
    setLocationId("");
    if (errors.locationId) {
      setErrors((prev) => ({ ...prev, locationId: undefined }));
    }
  }

  function validate(): boolean {
    const nextErrors: FormErrors = {};

    if (!title.trim()) {
      nextErrors.title = "Tytuł zgłoszenia jest wymagany.";
    }
    if (!category.trim()) {
      nextErrors.category = "Wybierz kategorię usterki.";
    }
    if (!locationId.trim()) {
      nextErrors.locationId = "Wybierz lokalizację usterki";
    }
    if (!description.trim()) {
      nextErrors.description = "Opis usterki jest wymagany.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);

    if (!validate()) {
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          category,
          locationId,
          description: description.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setServerError(data.error ?? "Nie udało się zapisać zgłoszenia.");
        return;
      }

      router.push("/tickets");
      router.refresh();
    } catch {
      setServerError("Wystąpił błąd sieci. Spróbuj ponownie.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-6 space-y-5 rounded-lg border border-gray-200 bg-white p-6 shadow-sm"
    >
      {serverError && (
        <div
          role="alert"
          className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {serverError}
        </div>
      )}

      {/* Tytuł */}
      <div>
        <label
          htmlFor="title"
          className="block text-sm font-medium text-gray-800"
        >
          Tytuł zgłoszenia <span className="text-red-600">*</span>
        </label>
        <input
          id="title"
          type="text"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (errors.title)
              setErrors((prev) => ({ ...prev, title: undefined }));
          }}
          placeholder="np. Cieknący kran w łazience"
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
        />
        {errors.title && (
          <p className="mt-1 text-xs font-medium text-red-600">
            {errors.title}
          </p>
        )}
      </div>

      {/* Kategoria */}
      <div>
        <label
          htmlFor="category"
          className="block text-sm font-medium text-gray-800"
        >
          Kategoria <span className="text-red-600">*</span>
        </label>
        <select
          id="category"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            if (errors.category)
              setErrors((prev) => ({ ...prev, category: undefined }));
          }}
          className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
        >
          <option value="">-- Wybierz kategorię --</option>
          {CATEGORY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {errors.category && (
          <p className="mt-1 text-xs font-medium text-red-600">
            {errors.category}
          </p>
        )}
      </div>

      {/* Kaskadowa lokalizacja: Budynek -> Piętro -> Pokój / część wspólna */}
      <div className="space-y-3 rounded-md border border-gray-200 bg-gray-50 p-4">
        <p className="text-sm font-medium text-gray-800">
          Lokalizacja usterki <span className="text-red-600">*</span>
        </p>

        <div className="grid gap-3 sm:grid-cols-3">
          {/* 1. Budynek */}
          <div>
            <label
              htmlFor="building"
              className="block text-xs font-medium text-gray-700"
            >
              Budynek
            </label>
            <select
              id="building"
              value={selectedBuilding}
              disabled={loadingLocations || !!locationsError}
              onChange={(e) => handleBuildingChange(e.target.value)}
              className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:bg-gray-100 disabled:text-gray-400"
            >
              <option value="">
                {loadingLocations ? "Ładowanie..." : "-- Wybierz budynek --"}
              </option>
              {buildings.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Piętro */}
          <div>
            <label
              htmlFor="floor"
              className="block text-xs font-medium text-gray-700"
            >
              Piętro
            </label>
            <select
              id="floor"
              value={selectedFloor}
              disabled={
                !selectedBuilding || loadingLocations || !!locationsError
              }
              onChange={(e) => handleFloorChange(e.target.value)}
              className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:bg-gray-100 disabled:text-gray-400"
            >
              <option value="">-- Wybierz piętro --</option>
              {floors.map((f) => (
                <option key={f} value={String(f)}>
                  Piętro {f}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Pokój lub część wspólna */}
          <div>
            <label
              htmlFor="locationId"
              className="block text-xs font-medium text-gray-700"
            >
              Pokój / część wspólna
            </label>
            <select
              id="locationId"
              value={locationId}
              disabled={
                !selectedBuilding ||
                selectedFloor === "" ||
                loadingLocations ||
                !!locationsError
              }
              onChange={(e) => {
                setLocationId(e.target.value);
                if (errors.locationId)
                  setErrors((prev) => ({ ...prev, locationId: undefined }));
              }}
              className="mt-1 block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:bg-gray-100 disabled:text-gray-400"
            >
              <option value="">-- Wybierz miejsce --</option>
              {rooms.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.roomOrArea}
                  {loc.description ? ` (${loc.description})` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {locationsError && (
          <p className="text-xs font-medium text-red-600">{locationsError}</p>
        )}
        {errors.locationId && (
          <p className="text-xs font-medium text-red-600">
            {errors.locationId}
          </p>
        )}
      </div>

      {/* Opis */}
      <div>
        <label
          htmlFor="description"
          className="block text-sm font-medium text-gray-800"
        >
          Opis usterki <span className="text-red-600">*</span>
        </label>
        <textarea
          id="description"
          rows={4}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            if (errors.description)
              setErrors((prev) => ({ ...prev, description: undefined }));
          }}
          placeholder="Opisz dokładnie problem, np. od kiedy występuje i czego dotyczy..."
          className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
        />
        {errors.description && (
          <p className="mt-1 text-xs font-medium text-red-600">
            {errors.description}
          </p>
        )}
      </div>

      {/* Przyciski akcji */}
      <div className="flex items-center justify-end gap-3 pt-2">
        <Link
          href="/tickets"
          className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Anuluj
        </Link>
        <button
          type="submit"
          disabled={submitting || loadingLocations}
          className="rounded-md bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors cursor-pointer"
        >
          {submitting ? "Zapisywanie..." : "Wyślij zgłoszenie"}
        </button>
      </div>
    </form>
  );
}
