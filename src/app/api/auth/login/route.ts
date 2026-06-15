import { NextResponse } from "next/server";
import { getStore } from "@/lib/db/store";
import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  newSessionToken,
  normalizeEmail,
  verifyPassword,
} from "@/lib/auth";
import { checkRateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const limited = checkRateLimit(req);
  if (limited) return limited;

  let body: { email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const email = normalizeEmail(body.email ?? "");
  const password = body.password ?? "";

  try {
    const store = await getStore();
    const user = await store.getUserByEmail(email);
    // Same response whether the email is unknown or the password is wrong.
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ error: "Incorrect email or password" }, { status: 401 });
    }
    const token = newSessionToken();
    await store.createSession(token, user.id, Date.now() + SESSION_TTL_MS);

    const res = NextResponse.json({ user: { id: user.id, email: user.email, guest: user.guest } });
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
