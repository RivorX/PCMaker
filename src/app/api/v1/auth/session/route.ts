
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  const session = await verifySession(token);

  if (!session) {
    return Response.json(
      { authenticated: false },
      {
        status: 401,
        headers: { "Cache-Control": "private, no-store" },
      }
    );
  }

  const displayName =
    [session.firstName, session.lastName]
      .filter(Boolean)
      .join(" ") || session.username;

  return Response.json(
    {
      authenticated: true,
      user: {
        username: session.username,
        firstName: session.firstName,
        lastName: session.lastName,
        displayName,
        role: session.role,
        canSaveConfigurations: Boolean(session.userId),
        id: session.userId,
      },
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
