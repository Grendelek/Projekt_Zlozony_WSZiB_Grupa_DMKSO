import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Nie zalogowano" }, { status: 401 });
    }
    if (session.user.role !== Role.ADMIN) {
      return NextResponse.json({ error: "Brak uprawnień" }, { status: 403 });
    }

    const users = await prisma.user.findMany({
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }, { email: "asc" }],
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
      },
    });

    return NextResponse.json({ users });
  } catch {
    return NextResponse.json({ error: "Błąd serwera" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Nie zalogowano" }, { status: 401 });
    }
    if (session.user.role !== Role.ADMIN) {
      return NextResponse.json({ error: "Brak uprawnień" }, { status: 403 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Nieprawidłowy JSON" },
        { status: 400 }
      );
    }

    const data = body as Record<string, unknown>;
    const userId = String(data.userId ?? "").trim();
    const role = String(data.role ?? "").trim();

    if (!userId) {
      return NextResponse.json(
        { error: "Identyfikator użytkownika jest wymagany" },
        { status: 400 }
      );
    }

    if (role !== Role.RESIDENT && role !== Role.ADMIN) {
      return NextResponse.json(
        { error: "Wybierz poprawną rolę (RESIDENT lub ADMIN)" },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { id: userId } });
    if (!existing) {
      return NextResponse.json(
        { error: "Nie znaleziono użytkownika" },
        { status: 404 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { role: role as Role },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
      },
    });

    return NextResponse.json({
      user: updated,
      message:
        "Rola została zmieniona. Dana osoba zobaczy nowe uprawnienia po ponownym logowaniu.",
    });
  } catch {
    return NextResponse.json(
      { error: "Nie udało się zmienić roli użytkownika" },
      { status: 500 }
    );
  }
}
