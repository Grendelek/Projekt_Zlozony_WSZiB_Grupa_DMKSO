import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/auth";

export async function proxy(req: NextRequest) {
  const session = await auth();
  const { pathname } = req.nextUrl;
  const role = session?.user?.role;

  const isTicketsRoute = pathname.startsWith("/tickets");
  const isAdminRoute = pathname.startsWith("/admin");
  const isLoginRoute = pathname === "/login";
  const isRegisterRoute = pathname === "/register";
  const isDashboardRoute = pathname === "/dashboard";

  // 1. Zalogowany użytkownik wchodzący na /login, /register lub /dashboard -> przekierowanie po roli
  if (session && (isLoginRoute || isRegisterRoute || isDashboardRoute)) {
    const target = role === "ADMIN" ? "/admin" : "/tickets";
    return NextResponse.redirect(new URL(target, req.url));
  }

  // 2. Niezalogowany użytkownik próbujący wejść na /tickets*, /admin* lub /dashboard -> /login
  if (!session && (isTicketsRoute || isAdminRoute || isDashboardRoute)) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // 3. Mieszkaniec (RESIDENT) próbujący wejść na /admin* -> /tickets
  if (session && isAdminRoute && role !== "ADMIN") {
    return NextResponse.redirect(new URL("/tickets", req.url));
  }

  // 4. Admin próbujący wejść na /tickets* -> /admin
  if (session && isTicketsRoute && role === "ADMIN") {
    return NextResponse.redirect(new URL("/admin", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/tickets/:path*", "/admin/:path*", "/login", "/register", "/dashboard"],
};
