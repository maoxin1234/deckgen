import { NextResponse } from "next/server";
import { getStore } from "@/lib/db/store";
import { DeckSchema } from "@/lib/deck/schema";
import { getCurrentUserId } from "@/lib/auth";

export const runtime = "nodejs";

// List the signed-in user's saved decks.
export async function GET() {
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  try {
    const store = await getStore();
    return NextResponse.json({ decks: await store.listDecks(userId) });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 503 });
  }
}

// Save / update one of the user's decks (upsert by id, ownership enforced).
export async function POST(req: Request) {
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
    const owner = await store.ownerOf(parsed.data.id);
    if (owner && owner !== userId) {
      return NextResponse.json({ error: "Not your deck" }, { status: 403 });
    }
    await store.upsertDeck(parsed.data, userId);
    return NextResponse.json({ ok: true, id: parsed.data.id });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 503 });
  }
}
