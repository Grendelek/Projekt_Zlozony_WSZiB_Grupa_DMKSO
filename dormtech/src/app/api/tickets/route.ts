import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  createResidentTicket,
  TicketCreateError,
} from "@/services/tickets/create-resident-ticket";

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: "Nie zalogowano" }, { status: 401 });
    }

    if (session.user.role !== Role.RESIDENT) {
      return NextResponse.json({ error: "Brak uprawnień" }, { status: 403 });
    }

    const tickets = await prisma.ticket.findMany({
      where: { reporterId: session.user.id },
      orderBy: { createdAt: "desc" },
      include: {
        location: {
          select: {
            id: true,
            building: true,
            floor: true,
            roomOrArea: true,
            description: true,
          },
        },
      },
    });

    return NextResponse.json({ tickets });
  } catch {
    return NextResponse.json({ error: "Błąd serwera" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json({ error: "Nie zalogowano" }, { status: 401 });
    }

    if (session.user.role !== Role.RESIDENT) {
      return NextResponse.json({ error: "Brak uprawnień" }, { status: 403 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Nieprawidłowy JSON" }, { status: 400 });
    }

    const data = body as Record<string, unknown>;
    const ticket = await createResidentTicket(session.user.id, {
      title: String(data.title ?? ""),
      description: String(data.description ?? ""),
      category: String(data.category ?? ""),
      locationId: String(data.locationId ?? ""),
    });

    return NextResponse.json({ ticket }, { status: 201 });
  } catch (error) {
    if (error instanceof TicketCreateError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.httpStatus },
      );
    }
    return NextResponse.json({ error: "Błąd serwera" }, { status: 500 });
  }
}