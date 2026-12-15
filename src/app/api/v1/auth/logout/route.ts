
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  deleteSession,
} from "@/lib/auth";

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  try {
    await deleteSession(token);
  } catch (error) {
    console.error("Nie udało się usunąć sesji z Redis:", error);

    return Response.json(
      { error: "Nie udało się bezpiecznie zakończyć sesji." },
      {
        status: 500,
        headers: { "Cache-Control": "private, no-store" },
      }
    );
  }

  const response = new NextResponse(null, {
    status: 303,
    headers: {
      Location: "/",
      "Cache-Control": "private, no-store",
    },
  });

  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  return response;
}
