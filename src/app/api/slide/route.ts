import { NextResponse } from "next/server";
import { regenerateSlide } from "@/lib/deck/generate";
import { SlideSchema } from "@/lib/deck/schema";
import { checkRateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const limited = checkRateLimit(req);
  if (limited) return limited;

  let body: {
    slide?: unknown;
    instruction?: string;
    deckTitle?: string;
    language?: string;
    provider?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = SlideSchema.safeParse(body.slide);
  if (!parsed.success) {
    return NextResponse.json({ error: "A valid slide is required" }, { status: 400 });
  }
  if (!body.instruction || !body.instruction.trim()) {
    return NextResponse.json({ error: "An instruction is required" }, { status: 400 });
  }

  try {
    const slide = await regenerateSlide(parsed.data, body.instruction, body.deckTitle ?? "", {
      language: body.language,
      provider: body.provider,
    });
    return NextResponse.json({ slide });
  } catch (err) {
    return NextResponse.json(
      { error: `Slide rewrite failed: ${(err as Error).message}` },
      { status: 502 },
    );
  }
}
