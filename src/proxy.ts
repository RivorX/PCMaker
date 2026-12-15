
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await verifySession(token);

  const pathname = request.nextUrl.pathname;

if (pathname === "/" && session) {
  const resetToken = request.nextUrl.searchParams.get("resetToken");

  if (resetToken) {
    return NextResponse.next();
  }

  const destination =
    session.role === "ADMIN" ? "/admin" : "/home";

  return NextResponse.redirect(new URL(destination, request.url));
}

  if (pathname.startsWith("/admin")) {
    if (!session || session.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/admin/:path*"],
};
