import OpenAI from "openai";

// Real image generation. Uses an OpenAI-compatible images endpoint (gpt-image-1
// by default). Enabled when OPENAI_API_KEY is set; otherwise throws a clear error.
// Configure with IMAGE_MODEL and OPENAI_BASE_URL.

export function imageGenAvailable(): boolean {
  return !!process.env.OPENAI_API_KEY;
}

export interface GeneratedImage {
  bytes: Uint8Array;
  mime: string;
}

export async function generateImage(prompt: string): Promise<GeneratedImage> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("Image generation is not configured (set OPENAI_API_KEY).");
  }
  const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL || undefined,
  });
  const model = process.env.IMAGE_MODEL || "gpt-image-1";

  const res = await client.images.generate({ model, prompt, size: "1024x1024" });
  const b64 = res.data?.[0]?.b64_json;
  if (b64) return { bytes: Uint8Array.from(Buffer.from(b64, "base64")), mime: "image/png" };

  // Some endpoints return a URL instead of base64; fetch it.
  const url = res.data?.[0]?.url;
  if (url) {
    const r = await fetch(url);
    const buf = new Uint8Array(await r.arrayBuffer());
    return { bytes: buf, mime: r.headers.get("content-type") || "image/png" };
  }
  throw new Error("Image provider returned no image");
}
