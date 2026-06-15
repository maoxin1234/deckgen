"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useDeckStore } from "@/lib/store";
import type { Deck } from "@/lib/deck/schema";
import { deckTheme } from "@/lib/deck/themes";
import { useT } from "@/lib/i18n";
import { SlideView } from "./SlideView";
import { ChevronLeft, ChevronRight, Present, X } from "./Icons";

// Route wrapper: reads the deck from the local store by id.
export function PresentView({ id }: { id: string }) {
  const router = useRouter();
  const hydrated = useDeckStore((s) => s.hydrated);
  const deck = useDeckStore((s) => s.decks[id]);
  if (!hydrated) return <Black>Loading…</Black>;
  if (!deck) return <Black>Deck not found.</Black>;
  return <Presenter deck={deck} onExit={() => router.push(`/editor/${id}`)} />;
}

// Reusable fullscreen presenter. Works with any deck object (local or shared).
export function Presenter({ deck, onExit }: { deck: Deck; onExit: () => void }) {
  const { t } = useT();
  const [i, setI] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const [presenter, setPresenter] = useState(false);

  const total = deck.slides.length;
  const transition = deck.transition ?? "rise";
  const next = useCallback(() => setI((v) => Math.min(v + 1, total - 1)), [total]);
  const prev = useCallback(() => setI((v) => Math.max(v - 1, 0)), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        prev();
      } else if (e.key === "Escape") {
        onExit();
      } else if (e.key.toLowerCase() === "f") {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
        else document.exitFullscreen?.();
      } else if (e.key.toLowerCase() === "n") {
        setShowNotes((v) => !v);
      } else if (e.key.toLowerCase() === "p") {
        setPresenter((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, onExit]);

  const theme = deckTheme(deck);
  const slide = deck.slides[i];
  const nextSlide = deck.slides[i + 1];

  return (
    <div style={{ position: "fixed", inset: 0, background: "#000", display: "flex" }}>
      <div
        style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", minWidth: 0 }}
        onClick={(e) => {
          const x = e.clientX / window.innerWidth;
          if (x > 0.35) next();
          else prev();
        }}
      >
        <div style={{ width: presenter ? "94%" : "min(100vw, calc(100vh * 16 / 9))" }}>
          {/* key forces a remount per slide so the entrance animation replays */}
          <SlideView key={slide.id} slide={slide} theme={theme} rounded={false} shadow={false} animate={transition} />
        </div>
      </div>

      {presenter && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            width: 360,
            flexShrink: 0,
            borderLeft: "1px solid #222",
            background: "#0c0d12",
            color: "#e8eaf2",
            padding: 18,
            display: "flex",
            flexDirection: "column",
            gap: 16,
            overflowY: "auto",
          }}
        >
          <Timer />
          <div>
            <div style={railLabel}>{t("present.next")} ({i + 2 <= total ? i + 2 : "—"}/{total})</div>
            {nextSlide ? <SlideView slide={nextSlide} theme={theme} rounded shadow={false} /> : <div style={{ color: "#9aa1b8", fontSize: 13 }}>{t("present.endOfDeck")}</div>}
          </div>
          <div style={{ flex: 1 }}>
            <div style={railLabel}>{t("present.speakerNotes")}</div>
            <div style={{ fontSize: 14, lineHeight: 1.5, color: "#cdd2e3" }}>
              {slide?.notes || <span style={{ color: "#6b7187" }}>{t("present.noNotes")}</span>}
            </div>
          </div>
        </div>
      )}

      <div
        className="no-print"
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "fixed",
          bottom: 18,
          left: presenter ? "calc(50% - 180px)" : "50%",
          transform: "translateX(-50%)",
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "8px 12px",
          background: "rgba(20,22,30,0.7)",
          border: "1px solid rgba(255,255,255,0.12)",
          borderRadius: 999,
          backdropFilter: "blur(8px)",
          color: "#fff",
          fontSize: 13,
        }}
      >
        <button className="btn btn-ghost" style={{ color: "#fff", padding: 6 }} onClick={prev} disabled={i === 0}>
          <ChevronLeft size={18} />
        </button>
        <span style={{ minWidth: 56, textAlign: "center" }}>
          {i + 1} / {total}
        </span>
        <button className="btn btn-ghost" style={{ color: "#fff", padding: 6 }} onClick={next} disabled={i >= total - 1}>
          <ChevronRight size={18} />
        </button>
        <button
          className="btn btn-ghost"
          style={{ color: presenter ? "var(--accent)" : "#fff", padding: 6 }}
          onClick={() => setPresenter((v) => !v)}
          title={t("present.presenter")}
        >
          <Present size={16} />
        </button>
        <button className="btn btn-ghost" style={{ color: "#fff", padding: "6px 10px", fontSize: 12 }} onClick={() => setShowNotes((v) => !v)}>
          {t("present.notes")}
        </button>
        <button className="btn btn-ghost" style={{ color: "#fff", padding: 6 }} onClick={onExit} title={t("present.exit")}>
          <X size={18} />
        </button>
      </div>

      {showNotes && !presenter && slide?.notes && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: "fixed",
            bottom: 70,
            left: "50%",
            transform: "translateX(-50%)",
            maxWidth: 720,
            width: "90%",
            background: "rgba(20,22,30,0.92)",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 12,
            padding: 16,
            color: "#e8eaf2",
            fontSize: 14,
            lineHeight: 1.5,
          }}
        >
          {slide.notes}
        </div>
      )}
    </div>
  );
}

const railLabel: React.CSSProperties = {
  fontSize: 11,
  textTransform: "uppercase",
  letterSpacing: 0.5,
  color: "#9aa1b8",
  marginBottom: 8,
};

function Timer() {
  const { t } = useT();
  const [secs, setSecs] = useState(0);
  const startRef = useRef(Date.now());
  useEffect(() => {
    const t = setInterval(() => setSecs(Math.floor((Date.now() - startRef.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, []);
  const mm = String(Math.floor(secs / 60)).padStart(2, "0");
  const ss = String(secs % 60).padStart(2, "0");
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <div style={{ fontSize: 34, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
        {mm}:{ss}
      </div>
      <button
        className="btn btn-ghost"
        style={{ color: "#9aa1b8", fontSize: 12, padding: "4px 8px" }}
        onClick={() => {
          startRef.current = Date.now();
          setSecs(0);
        }}
      >
        {t("present.reset")}
      </button>
    </div>
  );
}

function Black({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "#000", color: "#888", display: "flex", alignItems: "center", justifyContent: "center" }}>
      {children}
    </div>
  );
}
