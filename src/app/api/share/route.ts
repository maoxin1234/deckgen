import { NextResponse } from "next/server";
import { getStore } from "@/lib/db/store";
import { DeckSchema } from "@/lib/deck/schema";
import { checkRateLimit } from "@/lib/ratelimit";
import { getCurrentUserId } from "@/lib/auth";

export const runtime = "nodejs";

// Create an immutable, read-only snapshot and return its share token.
export async function POST(req: Request) {
  const limited = checkRateLimit(req);
  if (limited) return limited;

  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = DeckSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid deck" }, { status: 400 });
  try {
    const store = await getStore();
    const token = await store.createShare(parsed.data);
    return NextResponse.json({ token });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 503 });
  }
}
