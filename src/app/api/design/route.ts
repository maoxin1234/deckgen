import { NextResponse } from "next/server";
import { generateThemeDirections } from "@/lib/deck/design";
import { checkRateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const limited = checkRateLimit(req);
  if (limited) return limited;

  let body: { topic?: string; slideTitles?: string[]; count?: number; provider?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  if (!body.topic || !body.topic.trim()) {
    return NextResponse.json({ error: "A topic is required" }, { status: 400 });
  }
  try {
    const directions = await generateThemeDirections({
      topic: body.topic,
      slideTitles: body.slideTitles ?? [],
      count: body.count,
      provider: body.provider,
    });
    return NextResponse.json({ directions });
  } catch (err) {
    return NextResponse.json(
      { error: `Design generation failed: ${(err as Error).message}` },
      { status: 502 },
    );
  }
}
