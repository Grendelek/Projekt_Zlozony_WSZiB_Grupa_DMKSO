import { NextResponse } from "next/server";
import { Role, TicketPriority, TicketStatus } from "@prisma/client";
import { auth } from "@/auth";
import { TicketUpdateError, updateAdminTicket } from "@/services/tickets/update-admin-ticket";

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
    if (!session.user.id) {
      return NextResponse.json({ error: "Brak identyfikatora administratora" }, { status: 401 });
    }

    const { id } = await params;
    if (!id?.trim()) {
      return NextResponse.json({ error: "Brak ID zgłoszenia" }, { status: 400 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Niepoprawny JSON" }, { status: 400 });
    }

    if (body === null || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Oczekiwano obiektu JSON" }, { status: 400 });
    }

    const payload = body as Record<string, unknown>;
    const keys = Object.keys(payload);
    if (keys.length === 0 || keys.some((key) => key !== "status" && key !== "priority")) {
      return NextResponse.json({ error: "Podaj status i/lub priority" }, { status: 400 });
    }

    const hasStatus = Object.prototype.hasOwnProperty.call(payload, "status");
    const hasPriority = Object.prototype.hasOwnProperty.call(payload, "priority");
    if (hasStatus && !Object.values(TicketStatus).includes(payload.status as TicketStatus)) {
      return NextResponse.json({ error: "Nieprawidłowy status" }, { status: 400 });
    }
    if (hasPriority && !Object.values(TicketPriority).includes(payload.priority as TicketPriority)) {
      return NextResponse.json({ error: "Nieprawidłowy priorytet" }, { status: 400 });
    }

    const ticket = await updateAdminTicket(id, session.user.id, {
      status: hasStatus ? payload.status as TicketStatus : undefined,
      priority: hasPriority ? payload.priority as TicketPriority : undefined,
    });
    return NextResponse.json({ ticket });
  } catch (error) {
    if (error instanceof TicketUpdateError) {
      return NextResponse.json({ error: error.message }, { status: error.httpStatus });
    }
    return NextResponse.json({ error: "Błąd serwera" }, { status: 500 });
  }
}
