import { NextResponse } from "next/server";
import { generateDeck } from "@/lib/deck/generate";
import { OutlineSchema, type GenerateOptions } from "@/lib/deck/schema";
import { checkRateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: Request) {
  const limited = checkRateLimit(req);
  if (limited) return limited;

  let body: { outline?: unknown; options?: GenerateOptions };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = OutlineSchema.safeParse(body.outline);
  if (!parsed.success) {
    return NextResponse.json({ error: "A valid outline is required" }, { status: 400 });
  }
  const options: GenerateOptions = {
    prompt: body.options?.prompt ?? parsed.data.title,
    ...body.options,
  };

  try {
    const deck = await generateDeck(parsed.data, options);
    return NextResponse.json({ deck });
  } catch (err) {
    return NextResponse.json(
      { error: `Deck generation failed: ${(err as Error).message}` },
      { status: 502 },
    );
  }
}
