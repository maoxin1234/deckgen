import { getStore } from "@/lib/db/store";

export const runtime = "nodejs";

// Serve a stored generated image.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const store = await getStore();
    const img = await store.getImage(id);
    if (!img) return new Response("Not found", { status: 404 });
    return new Response(img.bytes as unknown as BodyInit, {
      headers: {
        "Content-Type": img.mime,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    return new Response((err as Error).message, { status: 503 });
  }
}
