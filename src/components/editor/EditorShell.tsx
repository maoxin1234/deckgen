"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useDeckStore } from "@/lib/store";
import { useAuth } from "@/lib/useAuth";
import { useT } from "@/lib/i18n";
import { AuthControl } from "../AuthControl";
import type { Slide } from "@/lib/deck/schema";
import { deckTheme } from "@/lib/deck/themes";
import { exportDeckToPptx } from "@/lib/export/pptx";
import { SlideView } from "../SlideView";
import { ThemePicker } from "../ThemePicker";
import { DesignDirections } from "../DesignDirections";
import { Inspector } from "./Inspector";
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  Cloud,
  Copy,
  Download,
  FileText,
  Palette,
  Plus,
  Present,
  Redo,
  Share,
  Spinner,
  Trash,
  Undo,
} from "../Icons";

export function EditorShell({ id }: { id: string }) {
  const { user, openAuth } = useAuth();
  const { t } = useT();
  const hydrated = useDeckStore((s) => s.hydrated);
  const deck = useDeckStore((s) => s.decks[id]);
  const saveDeck = useDeckStore((s) => s.saveDeck);
  const setTheme = useDeckStore((s) => s.setTheme);
  const setCustomTheme = useDeckStore((s) => s.setCustomTheme);
  const setTransition = useDeckStore((s) => s.setTransition);
  const setCloud = useDeckStore((s) => s.setCloud);
  const setDeckMeta = useDeckStore((s) => s.setDeckMeta);
  const updateSlide = useDeckStore((s) => s.updateSlide);
  const replaceSlide = useDeckStore((s) => s.replaceSlide);
  const addSlide = useDeckStore((s) => s.addSlide);
  const duplicateSlide = useDeckStore((s) => s.duplicateSlide);
  const removeSlide = useDeckStore((s) => s.removeSlide);
  const moveSlide = useDeckStore((s) => s.moveSlide);
  const moveSlideTo = useDeckStore((s) => s.moveSlideTo);
  const undo = useDeckStore((s) => s.undo);
  const redo = useDeckStore((s) => s.redo);
  const canUndo = useDeckStore((s) => s._past.length > 0);
  const canRedo = useDeckStore((s) => s._future.length > 0);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showThemes, setShowThemes] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [shareUrl, setShareUrl] = useState("");
  const [showShare, setShowShare] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [savingCloud, setSavingCloud] = useState(false);
  const [cloudTried, setCloudTried] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const slides = deck?.slides ?? [];
  const selected = useMemo(
    () => slides.find((s) => s.id === selectedId) ?? slides[0],
    [slides, selectedId],
  );

  useEffect(() => {
    if (deck && !selectedId && deck.slides[0]) setSelectedId(deck.slides[0].id);
  }, [deck, selectedId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (mod && (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey))) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  // If the deck isn't in local storage, try loading it from the cloud (so a
  // cloud-saved deck opens by URL on any device).
  useEffect(() => {
    if (!hydrated || deck || cloudTried) return;
    setCloudTried(true);
    fetch(`/api/decks/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.deck) saveDeck({ ...d.deck, cloud: true });
      })
      .catch(() => {});
  }, [hydrated, deck, cloudTried, id, saveDeck]);

  // Autosave cloud-enabled decks (debounced) whenever the deck changes.
  useEffect(() => {
    if (!deck?.cloud || !user) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      fetch("/api/decks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(deck),
      }).catch(() => {});
    }, 1500);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [deck, user]);

  if (!hydrated || (!deck && !cloudTried)) {
    return <Centered>Loading…</Centered>;
  }
  if (!deck) {
    return (
      <Centered>
        <p>Deck not found.</p>
        <Link href="/" className="btn" style={{ marginTop: 12 }}>
          <ChevronLeft size={16} /> Back to studio
        </Link>
      </Centered>
    );
  }

  const patch = (p: Partial<Slide>) => selected && updateSlide(deck.id, selected.id, p);
  const dt = deckTheme(deck);

  async function onExportPptx() {
    setExporting(true);
    try {
      await exportDeckToPptx(deck!);
    } finally {
      setExporting(false);
    }
  }

  async function onShare() {
    if (!user) {
      openAuth();
      return;
    }
    setSharing(true);
    setShowShare(true);
    try {
      const res = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(deck),
      });
      const data = await res.json();
      if (res.ok && data.token) setShareUrl(`${location.origin}/s/${data.token}`);
      else {
        setShowShare(false);
        alert(data.error || "Share failed (is a database configured?)");
      }
    } catch {
      setShowShare(false);
      alert("Share failed");
    } finally {
      setSharing(false);
    }
  }

  async function onSaveCloud() {
    if (!user) {
      openAuth();
      return;
    }
    setSavingCloud(true);
    try {
      const res = await fetch("/api/decks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...deck, cloud: true }),
      });
      const data = await res.json();
      if (res.ok) setCloud(deck!.id, true);
      else alert(data.error || "Save failed");
    } catch {
      alert("Save failed");
    } finally {
      setSavingCloud(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", overflow: "hidden" }}>
      {/* Toolbar */}
      <header
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "10px 16px",
          borderBottom: "1px solid var(--border)",
          background: "var(--panel)",
          flexShrink: 0,
        }}
      >
        <Link href="/" className="btn btn-ghost" title="Back">
          <ChevronLeft size={18} />
        </Link>
        <input
          value={deck.title}
          onChange={(e) => setDeckMeta(deck.id, { title: e.target.value })}
          style={{
            background: "transparent",
            border: "none",
            color: "var(--text)",
            fontSize: 16,
            fontWeight: 600,
            outline: "none",
            minWidth: 120,
            flex: "0 1 360px",
          }}
        />
        <div style={{ flex: 1 }} />

        <AuthControl />

        <button className="btn btn-ghost" title="Undo (Ctrl+Z)" onClick={undo} disabled={!canUndo} style={{ padding: 8 }}>
          <Undo size={16} />
        </button>
        <button className="btn btn-ghost" title="Redo (Ctrl+Shift+Z)" onClick={redo} disabled={!canRedo} style={{ padding: 8 }}>
          <Redo size={16} />
        </button>

        <button
          className="btn btn-ghost"
          title={deck.cloud ? "Saved to cloud (autosaving)" : "Save to cloud"}
          onClick={onSaveCloud}
          disabled={savingCloud}
          style={{ padding: 8, color: deck.cloud ? "var(--accent)" : undefined }}
        >
          {savingCloud ? <Spinner size={16} /> : <Cloud size={16} />}
        </button>

        <div style={{ position: "relative" }}>
          <button className="btn" onClick={onShare} disabled={sharing}>
            {sharing ? <Spinner size={16} /> : <Share size={16} />} {t("editor.share")}
          </button>
          {showShare && (
            <>
              <div onClick={() => setShowShare(false)} style={{ position: "fixed", inset: 0, zIndex: 20 }} />
              <div
                style={{
                  position: "absolute",
                  right: 0,
                  top: "calc(100% + 8px)",
                  width: 320,
                  background: "var(--panel-2)",
                  border: "1px solid var(--border)",
                  borderRadius: 12,
                  padding: 14,
                  zIndex: 21,
                  boxShadow: "0 14px 40px rgba(0,0,0,0.4)",
                }}
              >
                <div className="lbl">{t("editor.shareLink")}</div>
                {shareUrl ? (
                  <div style={{ display: "flex", gap: 6 }}>
                    <input className="field" readOnly value={shareUrl} onFocus={(e) => e.currentTarget.select()} />
                    <button className="btn" onClick={() => navigator.clipboard?.writeText(shareUrl)}>
                      <Copy size={15} />
                    </button>
                  </div>
                ) : (
                  <div style={{ color: "var(--muted)", fontSize: 13 }}>{t("editor.creatingLink")}</div>
                )}
                <p style={{ color: "var(--muted)", fontSize: 12, marginTop: 8 }}>{t("editor.shareNote")}</p>
              </div>
            </>
          )}
        </div>

        <div style={{ position: "relative" }}>
          <button className="btn" onClick={() => setShowThemes((v) => !v)}>
            <Palette size={16} /> {t("editor.theme")}
          </button>
          {showThemes && (
            <>
              <div onClick={() => setShowThemes(false)} style={{ position: "fixed", inset: 0, zIndex: 20 }} />
              <div
                style={{
                  position: "absolute",
                  right: 0,
                  top: "calc(100% + 8px)",
                  width: 340,
                  maxHeight: "76vh",
                  overflowY: "auto",
                  background: "var(--panel-2)",
                  border: "1px solid var(--border)",
                  borderRadius: 12,
                  padding: 14,
                  zIndex: 21,
                  boxShadow: "0 14px 40px rgba(0,0,0,0.4)",
                }}
              >
                <div className="lbl">{t("editor.presetThemes")}</div>
                <ThemePicker value={deck.theme} onChange={(id) => setTheme(deck.id, id)} />
                <div style={{ height: 1, background: "var(--border)", margin: "16px 0" }} />
                <div className="lbl">{t("editor.slideAnimation")}</div>
                <select
                  className="field"
                  value={deck.transition ?? "rise"}
                  onChange={(e) => setTransition(deck.id, e.target.value as typeof deck.transition)}
                  style={{ marginBottom: 4 }}
                >
                  <option value="none">{t("editor.animNone")}</option>
                  <option value="fade">{t("editor.animFade")}</option>
                  <option value="slide">{t("editor.animSlide")}</option>
                  <option value="rise">{t("editor.animRise")}</option>
                </select>
                <p style={{ color: "var(--muted)", fontSize: 12, margin: "6px 0 0" }}>{t("editor.playsInPresent")}</p>
                <div style={{ height: 1, background: "var(--border)", margin: "16px 0" }} />
                <div className="lbl">{t("editor.aiDesign")}</div>
                <p style={{ fontSize: 12, color: "var(--muted)", margin: "0 0 10px", lineHeight: 1.4 }}>
                  {t("editor.aiDesignDesc")}
                </p>
                <DesignDirections
                  topic={deck.title}
                  slideTitles={slides.map((s) => s.title ?? s.quote ?? "").filter(Boolean)}
                  activeThemeId={deck.theme}
                  onApply={(theme) => {
                    setCustomTheme(deck.id, theme);
                    setShowThemes(false);
                  }}
                />
              </div>
            </>
          )}
        </div>

        <button className="btn" onClick={onExportPptx} disabled={exporting}>
          {exporting ? <Spinner size={16} /> : <Download size={16} />} PPTX
        </button>
        <button className="btn" onClick={() => window.open(`/print/${deck.id}`, "_blank")}>
          <FileText size={16} /> PDF
        </button>
        <Link href={`/present/${deck.id}`} className="btn btn-primary">
          <Present size={16} /> {t("common.present")}
        </Link>
      </header>

      {/* Body */}
      <div className="editor-body" style={{ display: "grid", gridTemplateColumns: "228px 1fr 340px", flex: 1, overflow: "hidden" }}>
        {/* Slide list */}
        <aside style={{ borderRight: "1px solid var(--border)", overflowY: "auto", padding: 12, background: "var(--panel)" }}>
          <div style={{ display: "grid", gap: 10 }}>
            {slides.map((s, i) => (
              <button
                key={s.id}
                onClick={() => setSelectedId(s.id)}
                draggable
                onDragStart={() => setDragIndex(i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null && dragIndex !== i) moveSlideTo(deck.id, slides[dragIndex].id, i);
                  setDragIndex(null);
                }}
                style={{
                  position: "relative",
                  border: `2px solid ${s.id === selected?.id ? "var(--accent)" : "transparent"}`,
                  borderRadius: 10,
                  padding: 0,
                  cursor: "pointer",
                  background: "transparent",
                  textAlign: "left",
                  opacity: dragIndex === i ? 0.4 : 1,
                }}
              >
                <div style={{ position: "absolute", top: 4, left: 6, zIndex: 2, fontSize: 11, color: "#fff", textShadow: "0 1px 3px rgba(0,0,0,.6)" }}>
                  {i + 1}
                </div>
                <SlideView slide={s} theme={dt} rounded shadow={false} />
              </button>
            ))}
          </div>
          <button className="btn" style={{ width: "100%", justifyContent: "center", marginTop: 12 }} onClick={() => {
            const newId = addSlide(deck.id, selected?.id);
            if (newId) setSelectedId(newId);
          }}>
            <Plus size={16} /> {t("studio.addSlide")}
          </button>
        </aside>

        {/* Canvas */}
        <main style={{ overflow: "auto", padding: "28px 36px", display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          {selected && (
            <div style={{ width: "100%", maxWidth: 960 }}>
              <SlideView slide={selected} theme={dt} />
              <div style={{ display: "flex", gap: 8, marginTop: 14, justifyContent: "center", flexWrap: "wrap" }}>
                <button className="btn" onClick={() => moveSlide(deck.id, selected.id, -1)}>
                  <ArrowUp size={15} /> {t("common.up")}
                </button>
                <button className="btn" onClick={() => moveSlide(deck.id, selected.id, 1)}>
                  <ArrowDown size={15} /> {t("common.down")}
                </button>
                <button className="btn" onClick={() => {
                  const newId = duplicateSlide(deck.id, selected.id);
                  if (newId) setSelectedId(newId);
                }}>
                  <Copy size={15} /> {t("common.duplicate")}
                </button>
                <button
                  className="btn"
                  onClick={() => {
                    const idx = slides.findIndex((s) => s.id === selected.id);
                    removeSlide(deck.id, selected.id);
                    const next = slides[idx + 1] ?? slides[idx - 1];
                    if (next) setSelectedId(next.id);
                  }}
                  disabled={slides.length <= 1}
                >
                  <Trash size={15} /> {t("common.delete")}
                </button>
              </div>
            </div>
          )}
        </main>

        {/* Inspector */}
        <aside style={{ borderLeft: "1px solid var(--border)", overflowY: "auto", padding: 16, background: "var(--panel)" }}>
          <div style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: 0.5, color: "var(--muted)", marginBottom: 14 }}>
            {t("editor.editSlide")}
          </div>
          {selected && (
            <Inspector
              slide={selected}
              deckTitle={deck.title}
              onPatch={patch}
              onReplace={(sl) => replaceSlide(deck.id, sl)}
            />
          )}
        </aside>
      </div>
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100vh", color: "var(--muted)" }}>
      {children}
    </div>
  );
}
