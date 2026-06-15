"use client";

import { useState } from "react";
import { SLIDE_LAYOUTS, type Slide, type SlideLayout } from "@/lib/deck/schema";
import { useT } from "@/lib/i18n";
import { Plus, Sparkles, Spinner, Trash } from "../Icons";

// Right-hand editing panel. Renders only the fields relevant to the selected
// slide's layout, plus a per-slide AI assistant, a layout switcher and notes.
export function Inspector({
  slide,
  deckTitle,
  onPatch,
  onReplace,
}: {
  slide: Slide;
  deckTitle: string;
  onPatch: (patch: Partial<Slide>) => void;
  onReplace: (slide: Slide) => void;
}) {
  const { t } = useT();
  const layout = slide.layout;
  const changeLayout = (l: SlideLayout) => onPatch({ layout: l, ...defaultsForLayout(l, slide) });

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <SlideAI slide={slide} deckTitle={deckTitle} onReplace={onReplace} />

      <Field label={t("insp.layout")}>
        <select className="field" value={layout} onChange={(e) => changeLayout(e.target.value as SlideLayout)}>
          {SLIDE_LAYOUTS.map((l) => (
            <option key={l} value={l}>
              {t(`layout.${l}`)}
            </option>
          ))}
        </select>
      </Field>

      {layout === "quote" ? (
        <>
          <Field label={t("insp.quote")}>
            <textarea className="field" rows={4} value={slide.quote ?? ""} onChange={(e) => onPatch({ quote: e.target.value })} />
          </Field>
          <Field label={t("insp.attribution")}>
            <input className="field" value={slide.attribution ?? ""} onChange={(e) => onPatch({ attribution: e.target.value })} />
          </Field>
        </>
      ) : (
        <Field label={t("insp.title")}>
          <input className="field" value={slide.title ?? ""} onChange={(e) => onPatch({ title: e.target.value })} />
        </Field>
      )}

      {(layout === "title" || layout === "section") && (
        <Field label={t("insp.subtitle")}>
          <textarea className="field" rows={2} value={slide.subtitle ?? ""} onChange={(e) => onPatch({ subtitle: e.target.value })} />
        </Field>
      )}

      {(layout === "bullets" || layout === "conclusion") && (
        <Field label={t("insp.bullets")}>
          <StringList items={slide.bullets ?? []} onChange={(bullets) => onPatch({ bullets })} />
        </Field>
      )}

      {layout === "image-text" && (
        <>
          <Field label={t("insp.body")}>
            <textarea className="field" rows={4} value={slide.body ?? ""} onChange={(e) => onPatch({ body: e.target.value })} />
          </Field>
          <Field label={t("insp.imageDesc")}>
            <input className="field" value={slide.imagePrompt ?? ""} onChange={(e) => onPatch({ imagePrompt: e.target.value })} />
          </Field>
          <ImageGenButton slide={slide} onPatch={onPatch} />
          <Field label={t("insp.imageUrl")}>
            <input className="field" placeholder="https://…" value={slide.imageUrl ?? ""} onChange={(e) => onPatch({ imageUrl: e.target.value })} />
          </Field>
        </>
      )}

      {layout === "two-column" && (
        <ColumnsEditor columns={slide.columns ?? []} onChange={(columns) => onPatch({ columns })} />
      )}

      {layout === "stat" && <StatsEditor stats={slide.stats ?? []} onChange={(stats) => onPatch({ stats })} />}

      {layout === "chart" && <ChartEditor slide={slide} onPatch={onPatch} />}

      {layout === "timeline" && <TimelineEditor slide={slide} onPatch={onPatch} />}

      <Field label={t("insp.speakerNotes")}>
        <textarea className="field" rows={4} value={slide.notes ?? ""} onChange={(e) => onPatch({ notes: e.target.value })} />
      </Field>
    </div>
  );
}

const QUICK: { key: string; instruction: string }[] = [
  { key: "insp.shorten", instruction: "Make this slide more concise — fewer, tighter words." },
  { key: "insp.expand", instruction: "Add a bit more depth and a concrete detail." },
  { key: "insp.formal", instruction: "Rewrite in a more formal, professional tone." },
  { key: "insp.punchier", instruction: "Make it punchier and more engaging." },
];

function SlideAI({
  slide,
  deckTitle,
  onReplace,
}: {
  slide: Slide;
  deckTitle: string;
  onReplace: (slide: Slide) => void;
}) {
  const { t } = useT();
  const [busy, setBusy] = useState(false);
  const [instruction, setInstruction] = useState("");
  const [error, setError] = useState("");

  async function run(text: string) {
    if (!text.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/slide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slide, instruction: text, deckTitle }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI failed");
      onReplace(data.slide as Slide);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ border: "1px solid var(--border)", borderRadius: 12, padding: 12, background: "var(--panel-2)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, color: "var(--accent)" }}>
        {busy ? <Spinner size={15} /> : <Sparkles size={15} />}
        <span style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.5 }}>{t("insp.aiRewrite")}</span>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
        {QUICK.map((q) => (
          <button key={q.key} className="btn btn-ghost" style={{ fontSize: 12, padding: "5px 9px" }} disabled={busy} onClick={() => run(q.instruction)}>
            {t(q.key)}
          </button>
        ))}
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        <input
          className="field"
          placeholder={t("insp.aiPlaceholder")}
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && run(instruction)}
          disabled={busy}
        />
        <button className="btn btn-primary" disabled={busy || !instruction.trim()} onClick={() => run(instruction)}>
          {t("insp.go")}
        </button>
      </div>
      {error && <div style={{ color: "#ffb3bf", fontSize: 12, marginTop: 8 }}>{error}</div>}
    </div>
  );
}

function ImageGenButton({ slide, onPatch }: { slide: Slide; onPatch: (p: Partial<Slide>) => void }) {
  const { t } = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function generate() {
    const prompt = (slide.imagePrompt || slide.title || "").trim();
    if (!prompt || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Image generation failed");
      onPatch({ imageUrl: data.url });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <button className="btn" style={{ width: "100%", justifyContent: "center" }} onClick={generate} disabled={busy}>
        {busy ? <Spinner size={15} /> : <Sparkles size={15} />} {t("insp.generateImage")}
      </button>
      {error && <div style={{ color: "#ffb3bf", fontSize: 12, marginTop: 6 }}>{error}</div>}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="lbl">{label}</label>
      {children}
    </div>
  );
}

function StringList({
  items,
  onChange,
  placeholder,
}: {
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
}) {
  const { t } = useT();
  const set = (i: number, v: string) => onChange(items.map((it, idx) => (idx === i ? v : it)));
  const remove = (i: number) => onChange(items.filter((_, idx) => idx !== i));
  const add = () => onChange([...items, ""]);
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {items.map((it, i) => (
        <div key={i} style={{ display: "flex", gap: 6 }}>
          <input className="field" value={it} placeholder={placeholder} onChange={(e) => set(i, e.target.value)} />
          <button className="btn btn-ghost" style={{ padding: 8 }} onClick={() => remove(i)}>
            <Trash size={14} />
          </button>
        </div>
      ))}
      <button className="btn" style={{ justifyContent: "center" }} onClick={add}>
        <Plus size={14} /> {t("common.add")}
      </button>
    </div>
  );
}

function ColumnsEditor({
  columns,
  onChange,
}: {
  columns: { heading: string; bullets: string[] }[];
  onChange: (cols: { heading: string; bullets: string[] }[]) => void;
}) {
  const { t } = useT();
  const cols = columns.length ? columns : [{ heading: "", bullets: [] }, { heading: "", bullets: [] }];
  const setCol = (i: number, patch: Partial<{ heading: string; bullets: string[] }>) =>
    onChange(cols.map((c, idx) => (idx === i ? { ...c, ...patch } : c)));
  return (
    <div style={{ display: "grid", gap: 14 }}>
      {cols.slice(0, 2).map((c, i) => (
        <div key={i} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 12 }}>
          <label className="lbl">
            {t("insp.column")} {i + 1}
          </label>
          <input className="field" value={c.heading} onChange={(e) => setCol(i, { heading: e.target.value })} style={{ marginBottom: 8 }} />
          <label className="lbl">{t("insp.bullets")}</label>
          <StringList items={c.bullets} onChange={(bullets) => setCol(i, { bullets })} />
        </div>
      ))}
    </div>
  );
}

function StatsEditor({
  stats,
  onChange,
}: {
  stats: { value: string; label: string }[];
  onChange: (s: { value: string; label: string }[]) => void;
}) {
  const { t } = useT();
  const set = (i: number, patch: Partial<{ value: string; label: string }>) =>
    onChange(stats.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  const remove = (i: number) => onChange(stats.filter((_, idx) => idx !== i));
  const add = () => onChange([...stats, { value: "", label: "" }].slice(0, 4));
  return (
    <Field label={t("insp.stats")}>
      <div style={{ display: "grid", gap: 8 }}>
        {stats.map((s, i) => (
          <div key={i} style={{ display: "flex", gap: 6 }}>
            <input className="field" style={{ width: "40%" }} placeholder="92%" value={s.value} onChange={(e) => set(i, { value: e.target.value })} />
            <input className="field" value={s.label} onChange={(e) => set(i, { label: e.target.value })} />
            <button className="btn btn-ghost" style={{ padding: 8 }} onClick={() => remove(i)}>
              <Trash size={14} />
            </button>
          </div>
        ))}
        {stats.length < 4 && (
          <button className="btn" style={{ justifyContent: "center" }} onClick={add}>
            <Plus size={14} /> {t("insp.addStat")}
          </button>
        )}
      </div>
    </Field>
  );
}

function ChartEditor({ slide, onPatch }: { slide: Slide; onPatch: (p: Partial<Slide>) => void }) {
  const { t } = useT();
  const data = slide.chart?.data ?? [];
  const update = (next: { label: string; value: number }[]) => onPatch({ chart: { type: "bar", data: next } });
  const set = (i: number, patch: Partial<{ label: string; value: number }>) =>
    update(data.map((d, idx) => (idx === i ? { ...d, ...patch } : d)));
  return (
    <Field label={t("insp.chartData")}>
      <div style={{ display: "grid", gap: 8 }}>
        {data.map((d, i) => (
          <div key={i} style={{ display: "flex", gap: 6 }}>
            <input className="field" value={d.label} onChange={(e) => set(i, { label: e.target.value })} />
            <input className="field" style={{ width: 90 }} type="number" value={d.value} onChange={(e) => set(i, { value: Number(e.target.value) })} />
            <button className="btn btn-ghost" style={{ padding: 8 }} onClick={() => update(data.filter((_, idx) => idx !== i))}>
              <Trash size={14} />
            </button>
          </div>
        ))}
        {data.length < 7 && (
          <button className="btn" style={{ justifyContent: "center" }} onClick={() => update([...data, { label: "", value: 0 }])}>
            <Plus size={14} /> {t("insp.addBar")}
          </button>
        )}
      </div>
    </Field>
  );
}

function TimelineEditor({ slide, onPatch }: { slide: Slide; onPatch: (p: Partial<Slide>) => void }) {
  const { t } = useT();
  const items = slide.timeline ?? [];
  const update = (next: { when: string; title: string; detail?: string }[]) => onPatch({ timeline: next });
  const set = (i: number, patch: Partial<{ when: string; title: string; detail?: string }>) =>
    update(items.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  return (
    <Field label={t("insp.timeline")}>
      <div style={{ display: "grid", gap: 10 }}>
        {items.map((it, i) => (
          <div key={i} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 10, display: "grid", gap: 6 }}>
            <div style={{ display: "flex", gap: 6 }}>
              <input className="field" style={{ width: 120 }} placeholder={t("insp.when")} value={it.when} onChange={(e) => set(i, { when: e.target.value })} />
              <input className="field" placeholder={t("insp.title")} value={it.title} onChange={(e) => set(i, { title: e.target.value })} />
              <button className="btn btn-ghost" style={{ padding: 8 }} onClick={() => update(items.filter((_, idx) => idx !== i))}>
                <Trash size={14} />
              </button>
            </div>
            <input className="field" placeholder={t("insp.detailOptional")} value={it.detail ?? ""} onChange={(e) => set(i, { detail: e.target.value })} />
          </div>
        ))}
        <button className="btn" style={{ justifyContent: "center" }} onClick={() => update([...items, { when: "", title: "", detail: "" }])}>
          <Plus size={14} /> {t("insp.addMilestone")}
        </button>
      </div>
    </Field>
  );
}

// When switching layout, seed the fields the new layout needs so the preview isn't blank.
function defaultsForLayout(layout: SlideLayout, prev: Slide): Partial<Slide> {
  switch (layout) {
    case "bullets":
    case "conclusion":
      return prev.bullets?.length ? {} : { bullets: ["First point", "Second point"] };
    case "two-column":
      return prev.columns?.length
        ? {}
        : { columns: [{ heading: "Column A", bullets: ["Point"] }, { heading: "Column B", bullets: ["Point"] }] };
    case "stat":
      return prev.stats?.length ? {} : { stats: [{ value: "100%", label: "label" }] };
    case "chart":
      return prev.chart?.data?.length
        ? {}
        : { chart: { type: "bar", data: [{ label: "A", value: 30 }, { label: "B", value: 55 }, { label: "C", value: 80 }] } };
    case "timeline":
      return prev.timeline?.length
        ? {}
        : { timeline: [{ when: "Phase 1", title: "Kickoff" }, { when: "Phase 2", title: "Build" }] };
    case "quote":
      return prev.quote ? {} : { quote: prev.title || "A memorable quote.", attribution: "— Source" };
    case "image-text":
      return prev.body ? {} : { body: "Describe the point here.", imagePrompt: "An illustrative image" };
    case "title":
    case "section":
      return prev.subtitle ? {} : { subtitle: "Subtitle" };
    default:
      return {};
  }
}
