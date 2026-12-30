import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: "Nie zalogowano" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const building = searchParams.get("building")?.trim();
    const floorParam = searchParams.get("floor")?.trim();

    let floor: number | undefined;
    if (floorParam) {
      if (!/^-?\d+$/.test(floorParam)) {
        return NextResponse.json(
          { error: "Nieprawidłowe piętro" },
          { status: 400 },
        );
      }
      floor = Number(floorParam);
    }

    const where: { building?: string; floor?: number } = {};
    if (building) where.building = building;
    if (floor !== undefined) where.floor = floor;

    const locations = await prisma.location.findMany({
      where,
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