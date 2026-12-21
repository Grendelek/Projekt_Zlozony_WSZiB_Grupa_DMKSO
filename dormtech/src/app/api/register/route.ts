import { NextResponse } from "next/server";
import { registerResident, RegisterError } from "@/services/users/register-resident";

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Nieprawidłowy JSON" }, { status: 400 });
    }

    const data = body as Record<string, unknown>;
    const user = await registerResident({
      firstName: String(data.firstName ?? ""),
      lastName: String(data.lastName ?? ""),
      email: String(data.email ?? ""),
      password: String(data.password ?? ""),
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    if (error instanceof RegisterError) {
      return NextResponse.json({ error: error.message }, { status: error.httpStatus });
    }
    return NextResponse.json({ error: "Błąd serwera" }, { status: 500 });
  }
}