import { nanoid } from "nanoid";
import { getProvider } from "../llm";
import {
  DECK_JSON_SCHEMA,
  OUTLINE_JSON_SCHEMA,
  SLIDE_JSON_SCHEMA,
  type Deck,
  type GenerateOptions,
  type Outline,
  type Slide,
  type SlideLayout,
  SLIDE_LAYOUTS,
} from "./schema";
import {
  deckSystemPrompt,
  deckUserPrompt,
  outlineSystemPrompt,
  outlineUserPrompt,
  slideRewriteSystemPrompt,
  slideRewriteUserPrompt,
} from "./prompts";
import { DEFAULT_THEME_ID, getTheme } from "./themes";

// --- Stage 1: prompt -> outline ---
export async function generateOutline(opts: GenerateOptions): Promise<Outline> {
  const provider = getProvider(opts.provider);
  const raw = (await provider.generateJSON({
    system: outlineSystemPrompt(),
    user: outlineUserPrompt(opts),
    schema: OUTLINE_JSON_SCHEMA as unknown as Record<string, unknown>,
    schemaName: "deck_outline",
    maxTokens: 4000,
  })) as Partial<Outline>;

  const items = (raw.items ?? [])
    .filter((it) => it && typeof it.title === "string")
    .map((it) => ({
      title: String(it.title).trim() || "Untitled",
      layout: coerceLayout(it.layout),
      summary: String(it.summary ?? "").trim(),
    }));

  if (items.length === 0) throw new Error("Model returned an empty outline");

  return {
    title: String(raw.title ?? opts.prompt).trim() || opts.prompt,
    subtitle: raw.subtitle ? String(raw.subtitle).trim() : undefined,
    theme: opts.theme || pickTheme(raw.theme),
    items,
  };
}

// --- Stage 2: outline -> full deck ---
export async function generateDeck(outline: Outline, opts: GenerateOptions): Promise<Deck> {
  const provider = getProvider(opts.provider);
  const raw = (await provider.generateJSON({
    system: deckSystemPrompt(),
    user: deckUserPrompt(outline, opts),
    schema: DECK_JSON_SCHEMA as unknown as Record<string, unknown>,
    schemaName: "deck",
    // Decks are larger; give the model room.
    maxTokens: 16000,
  })) as { title?: string; subtitle?: string; slides?: unknown[] };

  const rawSlides = Array.isArray(raw.slides) ? raw.slides : [];
  let slides = rawSlides.map((s) => normalizeSlide(s as Record<string, unknown>));

  // If the model under-delivered, backfill from the outline so the deck still
  // matches what the user approved.
  if (slides.length === 0) {
    slides = outline.items.map((it) =>
      normalizeSlide({ layout: it.layout, title: it.title, body: it.summary }),
    );
  }

  return {
    id: nanoid(10),
    title: String(raw.title ?? outline.title).trim() || outline.title,
    subtitle: raw.subtitle ? String(raw.subtitle).trim() : outline.subtitle,
    theme: opts.theme || pickTheme(outline.theme),
    slides,
    createdAt: Date.now(),
    prompt: opts.prompt,
  };
}

// Convenience: outline + deck in one call (used by the one-shot generate endpoint).
export async function generateFullDeck(opts: GenerateOptions): Promise<Deck> {
  const outline = await generateOutline(opts);
  return generateDeck(outline, opts);
}

// --- Per-slide AI: rewrite/regenerate a single slide given an instruction ---
export async function regenerateSlide(
  slide: Slide,
  instruction: string,
  deckTitle: string,
  opts: { language?: string; provider?: string } = {},
): Promise<Slide> {
  const provider = getProvider(opts.provider);
  const raw = (await provider.generateJSON({
    system: slideRewriteSystemPrompt(),
    user: slideRewriteUserPrompt(slide, instruction, deckTitle, opts.language),
    schema: SLIDE_JSON_SCHEMA as unknown as Record<string, unknown>,
    schemaName: "slide_rewrite",
    maxTokens: 3000,
  })) as Record<string, unknown>;

  const next = normalizeSlide(raw);
  next.id = slide.id; // keep identity so the editor updates in place
  return next;
}

// ---- helpers ----

function coerceLayout(value: unknown): SlideLayout {
  return (SLIDE_LAYOUTS as readonly string[]).includes(value as string)
    ? (value as SlideLayout)
    : "bullets";
}

function pickTheme(value: unknown): string {
  const id = typeof value === "string" ? value : "";
  return getTheme(id).id === id ? id : DEFAULT_THEME_ID;
}

function asStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const arr = value.map((v) => String(v).trim()).filter(Boolean);
  return arr.length ? arr : undefined;
}

function normalizeSlide(s: Record<string, unknown>): Slide {
  const layout = coerceLayout(s.layout);
  const slide: Slide = {
    id: nanoid(8),
    layout,
    title: s.title ? String(s.title).trim() : undefined,
    subtitle: s.subtitle ? String(s.subtitle).trim() : undefined,
    body: s.body ? String(s.body).trim() : undefined,
    bullets: asStringArray(s.bullets),
    quote: s.quote ? String(s.quote).trim() : undefined,
    attribution: s.attribution ? String(s.attribution).trim() : undefined,
    notes: s.notes ? String(s.notes).trim() : undefined,
    imagePrompt: s.imagePrompt ? String(s.imagePrompt).trim() : undefined,
  };

  if (Array.isArray(s.columns)) {
    slide.columns = (s.columns as Record<string, unknown>[])
      .map((c) => ({
        heading: String(c.heading ?? "").trim(),
        bullets: asStringArray(c.bullets) ?? [],
      }))
      .filter((c) => c.heading || c.bullets.length);
  }
  if (Array.isArray(s.stats)) {
    slide.stats = (s.stats as Record<string, unknown>[])
      .map((st) => ({
        value: String(st.value ?? "").trim(),
        label: String(st.label ?? "").trim(),
      }))
      .filter((st) => st.value || st.label);
  }
  if (s.chart && typeof s.chart === "object") {
    const data = (s.chart as { data?: unknown }).data;
    if (Array.isArray(data)) {
      const points = (data as Record<string, unknown>[])
        .map((d) => ({ label: String(d.label ?? "").trim(), value: Number(d.value) }))
        .filter((d) => d.label && Number.isFinite(d.value));
      if (points.length) slide.chart = { type: "bar", data: points };
    }
  }
  if (Array.isArray(s.timeline)) {
    slide.timeline = (s.timeline as Record<string, unknown>[])
      .map((t) => ({
        when: String(t.when ?? "").trim(),
        title: String(t.title ?? "").trim(),
        detail: t.detail ? String(t.detail).trim() : undefined,
      }))
      .filter((t) => t.when || t.title);
  }
  if (s.imageUrl) slide.imageUrl = String(s.imageUrl).trim();

  // Guarantee the layout's primary field has *something* so rendering never breaks.
  if (!slide.title && layout !== "quote") slide.title = "Untitled";
  if (layout === "quote" && !slide.quote) slide.quote = slide.title ?? "";
  return slide;
}
