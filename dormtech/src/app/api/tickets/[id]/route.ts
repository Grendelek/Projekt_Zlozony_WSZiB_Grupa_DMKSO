import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { auth } from "@/auth";
import {
  deleteResidentTicket,
  getResidentTicket,
  ResidentTicketError,
  updateResidentTicket,
} from "@/services/tickets/resident-ticket";

type RouteContext = { params: Promise<{ id: string }> };

type ResidentContext =
  | { ok: true; userId: string; ticketId: string }
  | { ok: false; response: NextResponse };

const ALLOWED_FIELDS = new Set(["title", "description"]);

async function getResidentContext(params: RouteContext["params"]): Promise<ResidentContext> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, response: NextResponse.json({ error: "Nie zalogowano" }, { status: 401 }) };
  }
  if (session.user.role !== Role.RESIDENT) {
    return { ok: false, response: NextResponse.json({ error: "Brak uprawnień" }, { status: 403 }) };
  }

  const { id } = await params;
  if (!id?.trim()) {
    return { ok: false, response: NextResponse.json({ error: "Brak ID zgłoszenia" }, { status: 400 }) };
  }

  return { ok: true, userId: session.user.id, ticketId: id };
}

function errorResponse(error: unknown) {
  if (error instanceof ResidentTicketError) {
    return NextResponse.json({ error: error.message }, { status: error.httpStatus });
  }
  return NextResponse.json({ error: "Błąd serwera" }, { status: 500 });
}

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const ctx = await getResidentContext(params);
    if (!ctx.ok) return ctx.response;

    const ticket = await getResidentTicket(ctx.ticketId, ctx.userId);
    return NextResponse.json({ ticket });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const ctx = await getResidentContext(params);
    if (!ctx.ok) return ctx.response;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Nieprawidłowy JSON" }, { status: 400 });
    }
    if (body === null || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Oczekiwano obiektu JSON" }, { status: 400 });
    }

    // mieszkaniec zmienia tylko tytuł i opis
    const payload = body as Record<string, unknown>;
    const keys = Object.keys(payload);
    if (keys.length === 0 || keys.some((key) => !ALLOWED_FIELDS.has(key))) {
      return NextResponse.json({ error: "Dozwolone pola: title, description" }, { status: 400 });
    }
    if (keys.some((key) => typeof payload[key] !== "string")) {
      return NextResponse.json({ error: "Pola muszą być tekstem" }, { status: 400 });
    }

    const ticket = await updateResidentTicket(ctx.ticketId, ctx.userId, {
      title: payload.title as string | undefined,
      description: payload.description as string | undefined,
    });
    return NextResponse.json({ ticket });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const ctx = await getResidentContext(params);
    if (!ctx.ok) return ctx.response;

    await deleteResidentTicket(ctx.ticketId, ctx.userId);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
