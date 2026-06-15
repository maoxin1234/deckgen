"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useDeckStore } from "@/lib/store";
import { deckTheme } from "@/lib/deck/themes";
import { SlideView } from "./SlideView";

// Print-to-PDF view: every slide rendered at full page size, one per printed
// page. Opening this route auto-triggers the browser's print dialog, where the
// user picks "Save as PDF". Print CSS in globals.css sizes pages to 1280x720.
export function PrintView({ id }: { id: string }) {
  const hydrated = useDeckStore((s) => s.hydrated);
  const deck = useDeckStore((s) => s.decks[id]);

  useEffect(() => {
    if (hydrated && deck) {
      // Give fonts/layout a beat to settle before printing.
      const t = setTimeout(() => window.print(), 600);
      return () => clearTimeout(t);
    }
  }, [hydrated, deck]);

  if (!hydrated) return null;
  if (!deck) {
    return (
      <div style={{ padding: 40 }}>
        Deck not found. <Link href="/">Back</Link>
      </div>
    );
  }

  return (
    <div style={{ background: "#000" }}>
      <div className="no-print" style={{ position: "fixed", top: 12, right: 12, zIndex: 10 }}>
        <button className="btn btn-primary" onClick={() => window.print()}>
          Print / Save as PDF
        </button>
      </div>
      {deck.slides.map((s) => (
        <div
          key={s.id}
          className="print-page"
          style={{ width: "100vw", maxWidth: 1280, margin: "0 auto" }}
        >
          <SlideView slide={s} theme={deckTheme(deck)} rounded={false} shadow={false} />
        </div>
      ))}
    </div>
  );
}
