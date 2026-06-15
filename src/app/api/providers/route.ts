import { NextResponse } from "next/server";
import { listProviders } from "@/lib/llm";

export const runtime = "nodejs";

// Tells the UI which model backends are configured, and which one is the default.
export async function GET() {
  const providers = listProviders();
  const active = process.env.LLM_PROVIDER || providers.find((p) => p.available)?.id;
  return NextResponse.json({ providers, active });
}
