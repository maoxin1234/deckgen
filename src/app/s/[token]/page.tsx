import Link from "next/link";
import { getStore } from "@/lib/db/store";
import { SharedDeckViewer } from "@/components/SharedDeckViewer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let deck = null;
  try {
    const store = await getStore();
    deck = await store.getShare(token);
  } catch {
    deck = null;
  }

  if (!deck) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>This deck isn&rsquo;t available</h1>
        <p style={{ color: "var(--muted)" }}>The share link is invalid or has been removed.</p>
        <Link href="/" className="btn">
          Go to DeckGen
        </Link>
      </div>
    );
  }

  return <SharedDeckViewer deck={deck} />;
}
