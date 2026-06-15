import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { generateImage, imageGenAvailable } from "@/lib/image";
import { getStore } from "@/lib/db/store";
import { checkRateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 120;

// Generate an image from a prompt, store it, and return a stable URL to serve it.
export async function POST(req: Request) {
  const limited = checkRateLimit(req);
  if (limited) return limited;

  if (!imageGenAvailable()) {
    return NextResponse.json(
      { error: "Image generation is not configured. Set OPENAI_API_KEY, or paste an image URL." },
      { status: 501 },
    );
  }

  let body: { prompt?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!body.prompt || !body.prompt.trim()) {
    return NextResponse.json({ error: "A prompt is required" }, { status: 400 });
  }

  try {
    const img = await generateImage(body.prompt.trim());
    const id = nanoid(12);
    const store = await getStore();
    await store.putImage(id, img);
    return NextResponse.json({ url: `/api/image/${id}` });
  } catch (err) {
    return NextResponse.json({ error: `Image generation failed: ${(err as Error).message}` }, { status: 502 });
  }
}
