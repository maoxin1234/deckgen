import { NextResponse } from "next/server";
import { generateOutline } from "@/lib/deck/generate";
import type { GenerateOptions } from "@/lib/deck/schema";
import { checkRateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const limited = checkRateLimit(req);
  if (limited) return limited;

  let body: GenerateOptions;
  try {
    body = (await req.json()) as GenerateOptions;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!body.prompt || !body.prompt.trim()) {
    return NextResponse.json({ error: "A prompt is required" }, { status: 400 });
  }
  try {
    const outline = await generateOutline(body);
    return NextResponse.json({ outline });
  } catch (err) {
    return NextResponse.json(
      { error: `Outline generation failed: ${(err as Error).message}` },
      { status: 502 },
    );
  }
}
