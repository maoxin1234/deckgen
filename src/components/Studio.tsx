"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useDeckStore } from "@/lib/store";
import { THEMES, DEFAULT_THEME_ID } from "@/lib/deck/themes";
import { SLIDE_LAYOUTS, type Deck, type Outline, type OutlineItem } from "@/lib/deck/schema";
import type { ProviderInfo } from "@/lib/llm";
import { useT } from "@/lib/i18n";
import { ThemePicker } from "./ThemePicker";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { AuthControl } from "./AuthControl";
import { ArrowDown, ArrowUp, ChevronLeft, Copy, Plus, Sparkles, Spinner, Trash, Wand } from "./Icons";

type Step = "prompt" | "outline" | "building";

const EXAMPLES = [
  "A pitch deck for an AI-powered language learning app",
  "The history and future of electric vehicles",
  "Onboarding guide for new software engineers",
  "Q3 marketing strategy for a DTC coffee brand",
];

export function Studio() {
  const router = useRouter();
  const { t } = useT();
  const saveDeck = useDeckStore((s) => s.saveDeck);

  const [step, setStep] = useState<Step>("prompt");
  const [prompt, setPrompt] = useState("");
  const [slideCount, setSlideCount] = useState(8);
  const [tone, setTone] = useState("Professional");
  const [audience, setAudience] = useState("");
  const [language, setLanguage] = useState("English");
  const [theme, setTheme] = useState(DEFAULT_THEME_ID);
  const [provider, setProvider] = useState("");
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [outline, setOutline] = useState<Outline | null>(null);
  const [error, setError] = useState("");
  const [busyMsg, setBusyMsg] = useState("");

  useEffect(() => {
    fetch("/api/providers")
      .then((r) => r.json())
      .then((d: { providers: ProviderInfo[]; active?: string }) => {
        setProviders(d.providers ?? []);
        if (d.active) setProvider(d.active);
      })
      .catch(() => {});
  }, []);

  const options = useMemo(
    () => ({ prompt, slideCount, tone, audience, language, theme, provider: provider || undefined }),
    [prompt, slideCount, tone, audience, language, theme, provider],
  );

  async function makeOutline() {
    if (!prompt.trim()) return;
    setError("");
    setStep("building");
    setBusyMsg(t("studio.designingOutline"));
    try {
      const res = await fetch("/api/generate/outline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(options),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate outline");
      const o: Outline = data.outline;
      if (o.theme) setTheme(o.theme);
      setOutline(o);
      setStep("outline");
    } catch (e) {
      setError((e as Error).message);
      setStep("prompt");
    }
  }

  async function makeDeck() {
    if (!outline) return;
    setError("");
    setStep("building");
    setBusyMsg(t("studio.writingSlides"));
    try {
      const res = await fetch("/api/generate/deck", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outline: { ...outline, theme }, options }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to generate deck");
      const deck: Deck = { ...data.deck, theme };
      saveDeck(deck);
      router.push(`/editor/${deck.id}`);
    } catch (e) {
      setError((e as Error).message);
      setStep("outline");
    }
  }

  return (
    <div style={{ maxWidth: 880, margin: "0 auto", padding: "48px 24px 80px" }}>
      <Header />

      {error && (
        <div
          style={{
            background: "#3a1620",
            border: "1px solid #7d2b3b",
            color: "#ffd7de",
            borderRadius: 10,
            padding: "10px 14px",
            margin: "0 0 20px",
            fontSize: 14,
          }}
        >
          {error}
        </div>
      )}

      {step === "prompt" && (
        <PromptStep
          prompt={prompt}
          setPrompt={setPrompt}
          slideCount={slideCount}
          setSlideCount={setSlideCount}
          tone={tone}
          setTone={setTone}
          audience={audience}
          setAudience={setAudience}
          language={language}
          setLanguage={setLanguage}
          theme={theme}
          setTheme={setTheme}
          providers={providers}
          provider={provider}
          setProvider={setProvider}
          onSubmit={makeOutline}
        />
      )}

      {step === "outline" && outline && (
        <OutlineStep
          outline={outline}
          setOutline={setOutline}
          theme={theme}
          setTheme={setTheme}
          onBack={() => setStep("prompt")}
          onGenerate={makeDeck}
        />
      )}

      {step === "building" && <Building msg={busyMsg} />}

      {step === "prompt" && <RecentDecks />}
    </div>
  );
}

function Header() {
  const { t } = useT();
  return (
    <div style={{ marginBottom: 28 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--accent)" }}>
          <Sparkles size={22} />
          <span style={{ fontWeight: 700, letterSpacing: 0.3 }}>DeckGen</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <LanguageSwitcher />
          <AuthControl />
        </div>
      </div>
      <h1 style={{ fontSize: 40, fontWeight: 700, margin: "18px 0 8px", lineHeight: 1.1 }}>
        {t("studio.title")}
      </h1>
      <p style={{ color: "var(--muted)", fontSize: 17, maxWidth: 620 }}>{t("studio.desc")}</p>
    </div>
  );
}

function PromptStep(props: {
  prompt: string;
  setPrompt: (v: string) => void;
  slideCount: number;
  setSlideCount: (v: number) => void;
  tone: string;
  setTone: (v: string) => void;
  audience: string;
  setAudience: (v: string) => void;
  language: string;
  setLanguage: (v: string) => void;
  theme: string;
  setTheme: (v: string) => void;
  providers: ProviderInfo[];
  provider: string;
  setProvider: (v: string) => void;
  onSubmit: () => void;
}) {
  const p = props;
  const { t } = useT();
  return (
    <div
      style={{
        background: "var(--panel)",
        border: "1px solid var(--border)",
        borderRadius: 16,
        padding: 22,
      }}
    >
      <label className="lbl">{t("studio.promptLabel")}</label>
      <textarea
        className="field"
        rows={3}
        placeholder={t("studio.promptPlaceholder")}
        value={p.prompt}
        onChange={(e) => p.setPrompt(e.target.value)}
        style={{ resize: "vertical", fontSize: 16 }}
      />
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            className="btn btn-ghost"
            style={{ fontSize: 12.5, padding: "6px 10px", color: "var(--muted)" }}
            onClick={() => p.setPrompt(ex)}
          >
            {ex}
          </button>
        ))}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
          gap: 14,
          marginTop: 20,
        }}
      >
        <div>
          <label className="lbl">{t("studio.slides")}: {p.slideCount}</label>
          <input
            type="range"
            min={4}
            max={16}
            value={p.slideCount}
            onChange={(e) => p.setSlideCount(Number(e.target.value))}
            style={{ width: "100%", accentColor: "var(--accent)" }}
          />
        </div>
        <div>
          <label className="lbl">{t("studio.tone")}</label>
          <select className="field" value={p.tone} onChange={(e) => p.setTone(e.target.value)}>
            {["Professional", "Playful", "Academic", "Inspirational", "Minimal", "Bold"].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="lbl">{t("studio.audience")}</label>
          <input
            className="field"
            placeholder={t("studio.audiencePlaceholder")}
            value={p.audience}
            onChange={(e) => p.setAudience(e.target.value)}
          />
        </div>
        <div>
          <label className="lbl">{t("studio.language")}</label>
          <input
            className="field"
            value={p.language}
            onChange={(e) => p.setLanguage(e.target.value)}
          />
        </div>
      </div>

      <div style={{ marginTop: 20 }}>
        <label className="lbl">{t("studio.theme")}</label>
        <ThemePicker value={p.theme} onChange={p.setTheme} />
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
          marginTop: 22,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <label className="lbl" style={{ margin: 0 }}>
            {t("studio.model")}
          </label>
          <select
            className="field"
            style={{ width: "auto" }}
            value={p.provider}
            onChange={(e) => p.setProvider(e.target.value)}
          >
            {p.providers.map((pr) => (
              <option key={pr.id} value={pr.id} disabled={!pr.available}>
                {pr.label}
                {pr.available ? "" : ` — ${t("studio.notConfigured")}`}
              </option>
            ))}
          </select>
        </div>
        <button className="btn btn-primary" disabled={!p.prompt.trim()} onClick={p.onSubmit}>
          <Wand size={18} /> {t("studio.generateOutline")}
        </button>
      </div>
    </div>
  );
}

function OutlineStep(props: {
  outline: Outline;
  setOutline: (o: Outline) => void;
  theme: string;
  setTheme: (v: string) => void;
  onBack: () => void;
  onGenerate: () => void;
}) {
  const { outline, setOutline } = props;
  const { t } = useT();
  const update = (idx: number, patch: Partial<OutlineItem>) =>
    setOutline({ ...outline, items: outline.items.map((it, i) => (i === idx ? { ...it, ...patch } : it)) });
  const remove = (idx: number) =>
    setOutline({ ...outline, items: outline.items.filter((_, i) => i !== idx) });
  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= outline.items.length) return;
    const items = [...outline.items];
    [items[idx], items[target]] = [items[target], items[idx]];
    setOutline({ ...outline, items });
  };
  const add = () =>
    setOutline({
      ...outline,
      items: [...outline.items, { title: "New slide", layout: "bullets", summary: "" }],
    });

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
        <button className="btn btn-ghost" onClick={props.onBack}>
          <ChevronLeft size={16} /> {t("common.back")}
        </button>
        <span style={{ color: "var(--muted)", fontSize: 14 }}>{t("studio.reviewOutline")}</span>
      </div>

      <input
        className="field"
        value={outline.title}
        onChange={(e) => setOutline({ ...outline, title: e.target.value })}
        style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}
      />
      <input
        className="field"
        value={outline.subtitle ?? ""}
        placeholder="Subtitle"
        onChange={(e) => setOutline({ ...outline, subtitle: e.target.value })}
        style={{ marginBottom: 18, color: "var(--muted)" }}
      />

      <div style={{ display: "grid", gap: 10 }}>
        {outline.items.map((it, idx) => (
          <div
            key={idx}
            style={{
              display: "grid",
              gridTemplateColumns: "28px 1fr auto",
              gap: 10,
              alignItems: "start",
              background: "var(--panel)",
              border: "1px solid var(--border)",
              borderRadius: 12,
              padding: 12,
            }}
          >
            <div style={{ color: "var(--muted)", fontWeight: 700, paddingTop: 8 }}>{idx + 1}</div>
            <div style={{ display: "grid", gap: 8 }}>
              <input
                className="field"
                value={it.title}
                onChange={(e) => update(idx, { title: e.target.value })}
                style={{ fontWeight: 600 }}
              />
              <input
                className="field"
                value={it.summary}
                placeholder="What this slide covers…"
                onChange={(e) => update(idx, { summary: e.target.value })}
                style={{ fontSize: 13, color: "var(--muted)" }}
              />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <select
                className="field"
                value={it.layout}
                onChange={(e) => update(idx, { layout: e.target.value as OutlineItem["layout"] })}
                style={{ width: 130, fontSize: 12.5, padding: "6px 8px" }}
              >
                {SLIDE_LAYOUTS.map((l) => (
                  <option key={l} value={l}>
                    {t(`layout.${l}`)}
                  </option>
                ))}
              </select>
              <div style={{ display: "flex", gap: 6 }}>
                <button className="btn btn-ghost" style={{ padding: 6 }} onClick={() => move(idx, -1)}>
                  <ArrowUp size={14} />
                </button>
                <button className="btn btn-ghost" style={{ padding: 6 }} onClick={() => move(idx, 1)}>
                  <ArrowDown size={14} />
                </button>
                <button className="btn btn-ghost" style={{ padding: 6 }} onClick={() => remove(idx)}>
                  <Trash size={14} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <button className="btn" style={{ marginTop: 12 }} onClick={add}>
        <Plus size={16} /> {t("studio.addSlide")}
      </button>

      <div style={{ marginTop: 22 }}>
        <label className="lbl">{t("studio.theme")}</label>
        <ThemePicker value={props.theme} onChange={props.setTheme} />
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 22 }}>
        <button className="btn btn-primary" onClick={props.onGenerate} disabled={outline.items.length === 0}>
          <Sparkles size={18} /> {t("studio.generateDeck")}
        </button>
      </div>
    </div>
  );
}

function Building({ msg }: { msg: string }) {
  const { t } = useT();
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        padding: "80px 0",
        color: "var(--muted)",
      }}
    >
      <div style={{ color: "var(--accent)" }}>
        <Spinner size={36} />
      </div>
      <div style={{ fontSize: 16 }}>{msg}</div>
      <div style={{ fontSize: 13 }}>{t("studio.takesAFew")}</div>
    </div>
  );
}

function RecentDecks() {
  const router = useRouter();
  const { t } = useT();
  const decks = useDeckStore((s) => s.decks);
  const hydrated = useDeckStore((s) => s.hydrated);
  const deleteDeck = useDeckStore((s) => s.deleteDeck);
  const duplicateDeck = useDeckStore((s) => s.duplicateDeck);
  if (!hydrated) return null;
  const list = Object.values(decks).sort((a, b) => b.createdAt - a.createdAt);
  if (list.length === 0) return null;
  return (
    <div style={{ marginTop: 40 }}>
      <h2 style={{ fontSize: 14, textTransform: "uppercase", letterSpacing: 0.5, color: "var(--muted)" }}>
        {t("studio.recentDecks")}
      </h2>
      <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
        {list.map((d) => (
          <div
            key={d.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
              background: "var(--panel)",
              border: "1px solid var(--border)",
              borderRadius: 10,
              padding: "10px 12px 10px 14px",
            }}
          >
            <Link href={`/editor/${d.id}`} style={{ flex: 1, textDecoration: "none", color: "var(--text)" }}>
              <span style={{ fontWeight: 600 }}>{d.title}</span>
            </Link>
            <span style={{ color: "var(--muted)", fontSize: 13 }}>
              {d.slides.length} slides · {new Date(d.createdAt).toLocaleDateString()}
            </span>
            <button
              className="btn btn-ghost"
              style={{ padding: 7 }}
              title="Duplicate"
              onClick={() => {
                const id = duplicateDeck(d.id);
                if (id) router.push(`/editor/${id}`);
              }}
            >
              <Copy size={15} />
            </button>
            <button
              className="btn btn-ghost"
              style={{ padding: 7 }}
              title="Delete"
              onClick={() => {
                if (confirm(`Delete "${d.title}"?`)) deleteDeck(d.id);
              }}
            >
              <Trash size={15} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
