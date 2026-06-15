import { NextResponse } from "next/server";
import { getStore } from "@/lib/db/store";
import { SESSION_COOKIE, SESSION_TTL_MS, newSessionToken } from "@/lib/auth";
import { checkRateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

// Create an anonymous guest account with full access (same privileges as a normal
// user). Decks are private to this guest and persist while the session cookie lasts.
export async function POST(req: Request) {
  const limited = checkRateLimit(req);
  if (limited) return limited;

  try {
    const store = await getStore();
    const user = await store.createGuestUser();
    const token = newSessionToken();
    await store.createSession(token, user.id, Date.now() + SESSION_TTL_MS);

    const res = NextResponse.json({ user: { id: user.id, email: user.email, guest: true } });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_TTL_MS / 1000,
      secure: process.env.NODE_ENV === "production",
    });
    return res;
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 503 });
  }
}
