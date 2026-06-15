import { getProvider } from "../llm";
import { designSystemPrompt, designUserPrompt } from "./prompts";
import { FONT_NAMES, fontStack, type Theme } from "./themes";

// AI design-intelligence layer: the model proposes complete visual directions
// (palette + font pairing) tailored to a topic. Runs through the shared provider
// abstraction, so it works with whichever vendor is configured (Claude, OpenAI,
// Gemini, DeepSeek, Kimi, local, …) — exactly like text generation.

export interface ThemeDirection {
  theme: Theme; // ready to apply to a deck (id === "custom")
  rationale: string; // why it fits the topic
}

const HEX = "#[0-9a-fA-F]{6}";

export const DESIGN_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    directions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string" },
          rationale: { type: "string" },
          dark: { type: "boolean", description: "true for a dark background theme" },
          bg: { type: "string", description: "background hex, e.g. #0b1020" },
          bgGradient: { type: "string", description: "optional CSS gradient for the background" },
          surface: { type: "string", description: "card/panel hex" },
          text: { type: "string", description: "primary text hex (must contrast bg)" },
          muted: { type: "string", description: "secondary text hex" },
          accent: { type: "string", description: "primary accent hex" },
          accent2: { type: "string", description: "secondary accent hex" },
          border: { type: "string", description: "subtle border hex" },
          fontHead: { type: "string", enum: [...FONT_NAMES] },
          fontBody: { type: "string", enum: [...FONT_NAMES] },
        },
        required: ["name", "rationale", "dark", "bg", "surface", "text", "muted", "accent", "accent2", "border", "fontHead", "fontBody"],
      },
    },
  },
  required: ["directions"],
} as const;

export interface DesignOptions {
  topic: string;
  slideTitles?: string[];
  count?: number;
  provider?: string;
}

export async function generateThemeDirections(opts: DesignOptions): Promise<ThemeDirection[]> {
  const count = clamp(opts.count ?? 3, 2, 4);
  const provider = getProvider(opts.provider);
  const raw = (await provider.generateJSON({
    system: designSystemPrompt(count),
    user: designUserPrompt(opts.topic, opts.slideTitles ?? []),
    schema: DESIGN_JSON_SCHEMA as unknown as Record<string, unknown>,
    schemaName: "design_directions",
    maxTokens: 3000,
  })) as { directions?: unknown[] };

  const directions = Array.isArray(raw.directions) ? raw.directions : [];
  const mapped = directions
    .map((d) => normalizeDirection(d as Record<string, unknown>))
    .filter((d): d is ThemeDirection => d !== null);

  if (mapped.length === 0) throw new Error("The model returned no usable design directions");
  return mapped;
}

function normalizeDirection(d: Record<string, unknown>): ThemeDirection | null {
  const bg = hex(d.bg, "#0b1020");
  const text = hex(d.text, "#ffffff");
  const theme: Theme = {
    id: "custom",
    name: String(d.name ?? "Custom").trim().slice(0, 40) || "Custom",
    dark: typeof d.dark === "boolean" ? d.dark : isDark(bg),
    bg,
    bgGradient: validGradient(d.bgGradient),
    surface: hex(d.surface, mix(bg, text, 0.08)),
    text,
    muted: hex(d.muted, mix(text, bg, 0.45)),
    accent: hex(d.accent, "#6ea8fe"),
    accent2: hex(d.accent2, "#c08bff"),
    border: hex(d.border, mix(bg, text, 0.18)),
    fontHead: fontStack(String(d.fontHead ?? ""), "serif"),
    fontBody: fontStack(String(d.fontBody ?? ""), "sans"),
    googleFonts: [], // all candidate fonts are preloaded globally
  };
  return { theme, rationale: String(d.rationale ?? "").trim() };
}

// ---- color helpers ----
function hex(value: unknown, fallback: string): string {
  const s = String(value ?? "").trim();
  if (new RegExp(`^${HEX}$`).test(s)) return s.toLowerCase();
  // accept #abc shorthand
  const short = s.match(/^#([0-9a-fA-F]{3})$/);
  if (short) {
    const [r, g, b] = short[1].split("");
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback;
}

function validGradient(value: unknown): string | undefined {
  const s = String(value ?? "").trim();
  return /gradient\(/i.test(s) ? s : undefined;
}

function toRgb(h: string): [number, number, number] {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}
function isDark(h: string): boolean {
  const [r, g, b] = toRgb(h);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
}
function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = toRgb(a);
  const [br, bg, bb] = toRgb(b);
  const c = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, "0");
  return `#${c(ar, br)}${c(ag, bg)}${c(ab, bb)}`;
}
function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}
