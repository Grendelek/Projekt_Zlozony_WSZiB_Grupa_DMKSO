import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: "Nie zalogowano" }, { status: 401 });
    }

    const locations = await prisma.location.findMany({
      orderBy: [{ building: "asc" }, { floor: "asc" }, { roomOrArea: "asc" }],
      select: {
        id: true,
        building: true,
        floor: true,
        roomOrArea: true,
        description: true,
      },
    });

    return NextResponse.json({ locations });
  } catch {
    return NextResponse.json({ error: "Błąd serwera" }, { status: 500 });
  }
}