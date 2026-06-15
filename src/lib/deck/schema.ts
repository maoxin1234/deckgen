// Core data model for a generated presentation ("deck").
// One Deck has many Slides. Each Slide has a `layout` that decides which fields
// are rendered. Keeping the model flat (optional fields per layout) makes it easy
// to (a) constrain LLM output, (b) validate with zod, and (c) render/export.

import { z } from "zod";

export const SLIDE_LAYOUTS = [
  "title", // opening slide: big title + subtitle
  "section", // section divider
  "bullets", // heading + bullet list
  "two-column", // heading + two labelled columns
  "quote", // pull quote + attribution
  "stat", // one to four big numbers with labels
  "chart", // heading + simple bar chart
  "timeline", // heading + vertical timeline
  "image-text", // heading + body text + image
  "conclusion", // closing takeaways
] as const;

export type SlideLayout = (typeof SLIDE_LAYOUTS)[number];

export const ColumnSchema = z.object({
  heading: z.string(),
  bullets: z.array(z.string()),
});
export type Column = z.infer<typeof ColumnSchema>;

export const StatSchema = z.object({
  value: z.string(),
  label: z.string(),
});
export type Stat = z.infer<typeof StatSchema>;

export const ChartDatumSchema = z.object({
  label: z.string(),
  value: z.number(),
});
export const ChartSchema = z.object({
  type: z.literal("bar").optional(),
  data: z.array(ChartDatumSchema),
});
export type Chart = z.infer<typeof ChartSchema>;

export const TimelineItemSchema = z.object({
  when: z.string(),
  title: z.string(),
  detail: z.string().optional(),
});
export type TimelineItem = z.infer<typeof TimelineItemSchema>;

export const SlideSchema = z.object({
  id: z.string(),
  layout: z.enum(SLIDE_LAYOUTS),
  title: z.string().optional(),
  subtitle: z.string().optional(),
  body: z.string().optional(),
  bullets: z.array(z.string()).optional(),
  columns: z.array(ColumnSchema).optional(),
  quote: z.string().optional(),
  attribution: z.string().optional(),
  stats: z.array(StatSchema).optional(),
  chart: ChartSchema.optional(),
  timeline: z.array(TimelineItemSchema).optional(),
  notes: z.string().optional(), // speaker notes
  imagePrompt: z.string().optional(), // text description of a fitting visual
  imageUrl: z.string().optional(), // resolved image (pasted or AI-generated)
});
export type Slide = z.infer<typeof SlideSchema>;

// A theme is normally referenced by id (see themes.ts), but an AI-designed theme
// is stored inline on the deck. This mirrors the Theme interface in themes.ts.
export const ThemeSchema = z.object({
  id: z.string(),
  name: z.string(),
  dark: z.boolean(),
  bg: z.string(),
  bgGradient: z.string().optional(),
  surface: z.string(),
  text: z.string(),
  muted: z.string(),
  accent: z.string(),
  accent2: z.string(),
  border: z.string(),
  fontHead: z.string(),
  fontBody: z.string(),
  googleFonts: z.array(z.string()),
});

export const DeckSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string().optional(),
  theme: z.string(), // theme id, or "custom" when customTheme is set
  customTheme: ThemeSchema.optional(), // AI-designed theme (when theme === "custom")
  transition: z.enum(["none", "fade", "slide", "rise"]).optional(), // present-mode animation
  slides: z.array(SlideSchema),
  createdAt: z.number(),
  prompt: z.string().optional(), // the prompt that produced this deck
  cloud: z.boolean().optional(), // saved to the server (autosave enabled)
});
export type Deck = z.infer<typeof DeckSchema>;

// ---- Outline (the intermediate step the user can review/edit) ----

export const OutlineItemSchema = z.object({
  title: z.string(),
  layout: z.enum(SLIDE_LAYOUTS),
  summary: z.string(), // one line on what the slide should cover
});
export type OutlineItem = z.infer<typeof OutlineItemSchema>;

export const OutlineSchema = z.object({
  title: z.string(),
  subtitle: z.string().optional(),
  theme: z.string().optional(), // suggested theme id
  items: z.array(OutlineItemSchema),
});
export type Outline = z.infer<typeof OutlineSchema>;

// Generation request options shared by the UI and the API.
export interface GenerateOptions {
  prompt: string;
  slideCount?: number;
  tone?: string; // e.g. "professional", "playful", "academic"
  audience?: string; // e.g. "executives", "students"
  language?: string; // output language, e.g. "中文", "English"
  theme?: string;
  provider?: string; // override LLM provider
}

// ---- JSON Schemas handed to LLM providers that support structured output ----
// Hand-written (not derived) so we can keep them provider-friendly:
// additionalProperties:false everywhere, optional fields simply omitted from
// `required`. Anthropic's json_schema format and Ollama's `format` accept this
// shape directly; for OpenAI we fall back to plain JSON mode + zod validation.

const columnJsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    heading: { type: "string" },
    bullets: { type: "array", items: { type: "string" } },
  },
  required: ["heading", "bullets"],
};

const statJsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    value: { type: "string", description: "the headline number, e.g. '92%' or '$1.2B'" },
    label: { type: "string", description: "short caption under the number" },
  },
  required: ["value", "label"],
};

export const OUTLINE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string", description: "deck title" },
    subtitle: { type: "string", description: "one-line deck subtitle" },
    theme: {
      type: "string",
      description: "suggested theme id (see provided list); pick what fits the topic",
    },
    items: {
      type: "array",
      description: "ordered slides",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          title: { type: "string" },
          layout: { type: "string", enum: [...SLIDE_LAYOUTS] },
          summary: { type: "string", description: "what this slide should cover, one sentence" },
        },
        required: ["title", "layout", "summary"],
      },
    },
  },
  required: ["title", "subtitle", "theme", "items"],
} as const;

export const SLIDE_JSON_SCHEMA = {
        type: "object",
        additionalProperties: false,
        properties: {
          layout: { type: "string", enum: [...SLIDE_LAYOUTS] },
          title: { type: "string" },
          subtitle: { type: "string" },
          body: { type: "string", description: "a short paragraph (markdown allowed)" },
          bullets: { type: "array", items: { type: "string" } },
          columns: { type: "array", items: columnJsonSchema },
          quote: { type: "string" },
          attribution: { type: "string" },
          stats: { type: "array", items: statJsonSchema },
          chart: {
            type: "object",
            additionalProperties: false,
            description: "for the 'chart' layout: a small bar chart",
            properties: {
              type: { type: "string", enum: ["bar"] },
              data: {
                type: "array",
                items: {
                  type: "object",
                  additionalProperties: false,
                  properties: { label: { type: "string" }, value: { type: "number" } },
                  required: ["label", "value"],
                },
              },
            },
            required: ["data"],
          },
          timeline: {
            type: "array",
            description: "for the 'timeline' layout: ordered milestones",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                when: { type: "string", description: "date/label, e.g. '2024' or 'Phase 1'" },
                title: { type: "string" },
                detail: { type: "string" },
              },
              required: ["when", "title"],
            },
          },
          notes: { type: "string", description: "speaker notes for this slide" },
          imagePrompt: {
            type: "string",
            description: "describe an image that would fit this slide",
          },
        },
        required: ["layout", "title"],
} as const;

export const DECK_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string" },
    subtitle: { type: "string" },
    slides: { type: "array", items: SLIDE_JSON_SCHEMA },
  },
  required: ["title", "slides"],
} as const;
