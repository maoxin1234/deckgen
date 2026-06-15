"use client";

import { useState } from "react";
import type { Deck } from "@/lib/deck/schema";
import { deckTheme } from "@/lib/deck/themes";
import { useT } from "@/lib/i18n";
import { SlideView } from "./SlideView";
import { Presenter } from "./PresentView";
import { Present, Sparkles } from "./Icons";

// Read-only public viewer for a shared deck (no editing, no store).
export function SharedDeckViewer({ deck }: { deck: Deck }) {
  const { t } = useT();
  const [presenting, setPresenting] = useState(false);
  const theme = deckTheme(deck);

  if (presenting) return <Presenter deck={deck} onExit={() => setPresenting(false)} />;

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: "24px 20px 80px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20, gap: 12, flexWrap: "wrap" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--accent)", fontSize: 13, fontWeight: 700 }}>
            <Sparkles size={16} /> DeckGen
          </div>
          <h1 style={{ fontSize: 26, fontWeight: 700, margin: "6px 0 0" }}>{deck.title}</h1>
          {deck.subtitle && <p style={{ color: "var(--muted)", margin: "4px 0 0" }}>{deck.subtitle}</p>}
        </div>
        <button className="btn btn-primary" onClick={() => setPresenting(true)}>
          <Present size={16} /> {t("share.present")}
        </button>
      </div>

      <div style={{ display: "grid", gap: 16 }}>
        {deck.slides.map((s) => (
          <SlideView key={s.id} slide={s} theme={theme} />
        ))}
      </div>

      <p style={{ textAlign: "center", color: "var(--muted)", fontSize: 13, marginTop: 28 }}>
        <a href="/" style={{ color: "var(--accent)" }}>
          {t("share.madeWith")}
        </a>
      </p>
    </div>
  );
}
