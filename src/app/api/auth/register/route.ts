import { NextResponse } from "next/server";
import { getStore } from "@/lib/db/store";
import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  hashPassword,
  isValidEmail,
  newSessionToken,
  normalizeEmail,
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
  if (!isValidEmail(email)) return NextResponse.json({ error: "Enter a valid email" }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters" }, { status: 400 });

  try {
    const store = await getStore();
    if (await store.getUserByEmail(email)) {
      return NextResponse.json({ error: "An account with that email already exists" }, { status: 409 });
    }
    const user = await store.createUser(email, hashPassword(password));
    const token = newSessionToken();
    await store.createSession(token, user.id, Date.now() + SESSION_TTL_MS);

    const res = NextResponse.json({ user: { id: user.id, email: user.email, guest: false } });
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
