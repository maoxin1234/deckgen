import { NextResponse } from "next/server";
import { getStore } from "@/lib/db/store";
import { getCurrentUserId, hashPassword, isValidEmail, normalizeEmail } from "@/lib/auth";

export const runtime = "nodejs";

// Convert the current guest account into a permanent one (set email + password),
// keeping all of the guest's decks.
export async function POST(req: Request) {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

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
    const me = await store.getUserById(userId);
    if (!me) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    if (!me.guest) return NextResponse.json({ error: "Account is already registered" }, { status: 400 });

    const existing = await store.getUserByEmail(email);
    if (existing && existing.id !== userId) {
      return NextResponse.json({ error: "An account with that email already exists" }, { status: 409 });
    }
    await store.upgradeUser(userId, email, hashPassword(password));
    return NextResponse.json({ user: { id: userId, email, guest: false } });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 503 });
  }
}
