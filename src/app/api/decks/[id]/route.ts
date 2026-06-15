import { NextResponse } from "next/server";
import { getStore } from "@/lib/db/store";
import { getCurrentUserId } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  try {
    const store = await getStore();
    const owner = await store.ownerOf(id);
    if (!owner) return NextResponse.json({ error: "Not found" }, { status: 404 });
    if (owner !== userId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const deck = await store.getDeck(id);
    if (!deck) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ deck });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 503 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getCurrentUserId();
  if (!userId) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  try {
    const store = await getStore();
    const owner = await store.ownerOf(id);
    if (owner && owner !== userId) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    await store.deleteDeck(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 503 });
  }
}
