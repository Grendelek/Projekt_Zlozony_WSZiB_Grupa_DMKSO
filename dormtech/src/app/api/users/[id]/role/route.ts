import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { auth } from "@/auth";
import {
  updateUserRole,
  UserRoleError,
} from "@/services/users/admin-users";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Nie zalogowano" }, { status: 401 });
    }
    if (session.user.role !== Role.ADMIN) {
      return NextResponse.json({ error: "Brak uprawnień" }, { status: 403 });
    }

    const { id } = await params;
    if (!id?.trim()) {
      return NextResponse.json(
        { error: "Brak ID użytkownika" },
        { status: 400 },
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Niepoprawny JSON" }, { status: 400 });
    }

    if (body === null || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Oczekiwano obiektu JSON" },
        { status: 400 },
      );
    }

    const payload = body as Record<string, unknown>;
    const keys = Object.keys(payload);
    if (keys.length !== 1 || keys[0] !== "role") {
      return NextResponse.json({ error: "Podaj rolę" }, { status: 400 });
    }
    if (!Object.values(Role).includes(payload.role as Role)) {
      return NextResponse.json(
        { error: "Nieprawidłowa rola" },
        { status: 400 },
      );
    }

    const user = await updateUserRole(id, payload.role as Role);
    return NextResponse.json({ user });
  } catch (error) {
    if (error instanceof UserRoleError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.httpStatus },
      );
    }
    return NextResponse.json({ error: "Błąd serwera" }, { status: 500 });
  }
}




