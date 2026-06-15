import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/auth";
import { getStore } from "@/lib/db/store";

export const runtime = "nodejs";

// Returns the signed-in user (or null). Used by the client AuthProvider.
export async function GET() {
  try {
    const userId = await getCurrentUserId();
    if (!userId) return NextResponse.json({ user: null });
    const store = await getStore();
    const user = await store.getUserById(userId);
    return NextResponse.json({ user: user ? { id: user.id, email: user.email, guest: user.guest } : null });
  } catch {
    return NextResponse.json({ user: null });
  }
}
