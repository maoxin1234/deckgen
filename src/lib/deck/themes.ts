// Visual themes for decks. Each theme is a self-contained palette + type system.
// Slides are rendered with inline styles driven by these values so a theme can be
// swapped instantly without recompiling Tailwind. Colors are plain hex so they
// also flow straight into the PPTX exporter.

export interface Theme {
  id: string;
  name: string;
  dark: boolean;
  bg: string; // slide background (solid)
  bgGradient?: string; // optional CSS gradient for the slide background
  surface: string; // cards / column blocks
  text: string; // primary text
  muted: string; // secondary text
  accent: string; // primary accent
  accent2: string; // secondary accent
  border: string;
  fontHead: string; // CSS font-family stack for headings
  fontBody: string; // CSS font-family stack for body
  // Google Fonts families to load (matched to fontHead/fontBody).
  googleFonts: string[];
}

export const THEMES: Theme[] = [
  {
    id: "midnight",
    name: "Midnight",
    dark: true,
    bg: "#0b1020",
    bgGradient: "radial-gradient(1200px 600px at 80% -10%, #1c2a52 0%, #0b1020 60%)",
    surface: "#161d36",
    text: "#eef1f8",
    muted: "#97a0bf",
    accent: "#6ea8fe",
    accent2: "#c08bff",
    border: "#26304f",
    fontHead: "'Space Grotesk', system-ui, sans-serif",
    fontBody: "'Inter', system-ui, sans-serif",
    googleFonts: ["Space+Grotesk:wght@500;600;700", "Inter:wght@400;500;600"],
  },
  {
    // Anthropic / Claude visual language: warm cream ground, near-black text,
    // a single clay-coral accent, serif display + clean sans body.
    id: "claude",
    name: "Claude",
    dark: false,
    bg: "#F0EEE6",
    bgGradient: "linear-gradient(160deg, #F7F5EF 0%, #ECE9DF 100%)",
    surface: "#FBFAF6",
    text: "#1F1E1D",
    muted: "#6B665C",
    accent: "#CC785C", // "book cloth" clay coral
    accent2: "#788C5D", // muted olive
    border: "#E3DED2",
    fontHead: "'Fraunces', Georgia, serif",
    fontBody: "'Inter', system-ui, sans-serif",
    googleFonts: ["Fraunces:opsz,wght@9..144,500;9..144,600", "Inter:wght@400;500;600"],
  },
  {
    id: "editorial",
    name: "Editorial",
    dark: false,
    bg: "#f6f2e9",
    bgGradient: "linear-gradient(160deg, #faf7f0 0%, #f1e9da 100%)",
    surface: "#fffdf8",
    text: "#27211a",
    muted: "#6f6457",
    accent: "#b4502d",
    accent2: "#1f6f5c",
    border: "#e3d9c6",
    fontHead: "'Fraunces', Georgia, serif",
    fontBody: "'Newsreader', Georgia, serif",
    googleFonts: ["Fraunces:opsz,wght@9..144,500;9..144,600", "Newsreader:wght@400;500"],
  },
  {
    id: "sunset",
    name: "Sunset",
    dark: true,
    bg: "#1a1224",
    bgGradient: "linear-gradient(150deg, #2a1335 0%, #181024 55%, #20122a 100%)",
    surface: "#271a36",
    text: "#fdeef2",
    muted: "#c5a7c0",
    accent: "#ff7a59",
    accent2: "#ffd166",
    border: "#3a2748",
    fontHead: "'Clash Display', 'Space Grotesk', sans-serif",
    fontBody: "'Inter', system-ui, sans-serif",
    googleFonts: ["Space+Grotesk:wght@500;600;700", "Inter:wght@400;500;600"],
  },
  {
    id: "forest",
    name: "Forest",
    dark: false,
    bg: "#f3f6f1",
    bgGradient: "linear-gradient(160deg, #f6f9f4 0%, #e7efe3 100%)",
    surface: "#ffffff",
    text: "#1d2a22",
    muted: "#5d6f63",
    accent: "#2f7d57",
    accent2: "#c2843a",
    border: "#d8e2d4",
    fontHead: "'Sora', system-ui, sans-serif",
    fontBody: "'Inter', system-ui, sans-serif",
    googleFonts: ["Sora:wght@500;600;700", "Inter:wght@400;500;600"],
  },
  {
    id: "mono",
    name: "Mono",
    dark: false,
    bg: "#ffffff",
    surface: "#f4f4f5",
    text: "#101012",
    muted: "#6b6b72",
    accent: "#111113",
    accent2: "#e4572e",
    border: "#e4e4e7",
    fontHead: "'Space Grotesk', system-ui, sans-serif",
    fontBody: "'IBM Plex Sans', system-ui, sans-serif",
    googleFonts: ["Space+Grotesk:wght@500;600;700", "IBM+Plex+Sans:wght@400;500;600"],
  },
  {
    id: "ocean",
    name: "Ocean",
    dark: true,
    bg: "#06141c",
    bgGradient: "radial-gradient(1000px 500px at 20% -20%, #0d3a4a 0%, #06141c 60%)",
    surface: "#0e2330",
    text: "#e8f6fb",
    muted: "#8db4c2",
    accent: "#39c5bb",
    accent2: "#7ed0ff",
    border: "#15303d",
    fontHead: "'Sora', system-ui, sans-serif",
    fontBody: "'Inter', system-ui, sans-serif",
    googleFonts: ["Sora:wght@500;600;700", "Inter:wght@400;500;600"],
  },
];

export const DEFAULT_THEME_ID = "midnight";

export function getTheme(id: string | undefined): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

// Resolve the effective theme for a deck: a deck may carry an AI-generated
// `customTheme` (theme id === "custom"); otherwise use a named preset.
export function deckTheme(deck: { theme: string; customTheme?: Theme | null }): Theme {
  if (deck.theme === "custom" && deck.customTheme) return deck.customTheme;
  return getTheme(deck.theme);
}

// ---- Font registry ----
// Curated Google Fonts the AI designer may choose from. All are preloaded (see
// googleFontsHref) so an AI-designed theme renders instantly without a font flash.
export interface FontOption {
  name: string; // display name (what the model picks)
  stack: string; // CSS font-family stack
  spec: string; // Google Fonts css2 family query
  kind: "sans" | "serif" | "mono";
}

export const FONT_OPTIONS: FontOption[] = [
  { name: "Space Grotesk", stack: "'Space Grotesk', system-ui, sans-serif", spec: "Space+Grotesk:wght@500;600;700", kind: "sans" },
  { name: "Sora", stack: "'Sora', system-ui, sans-serif", spec: "Sora:wght@500;600;700", kind: "sans" },
  { name: "Inter", stack: "'Inter', system-ui, sans-serif", spec: "Inter:wght@400;500;600", kind: "sans" },
  { name: "Manrope", stack: "'Manrope', system-ui, sans-serif", spec: "Manrope:wght@500;600;700", kind: "sans" },
  { name: "DM Sans", stack: "'DM Sans', system-ui, sans-serif", spec: "DM+Sans:wght@400;500;700", kind: "sans" },
  { name: "IBM Plex Sans", stack: "'IBM Plex Sans', system-ui, sans-serif", spec: "IBM+Plex+Sans:wght@400;500;600", kind: "sans" },
  { name: "Work Sans", stack: "'Work Sans', system-ui, sans-serif", spec: "Work+Sans:wght@400;500;600", kind: "sans" },
  { name: "Fraunces", stack: "'Fraunces', Georgia, serif", spec: "Fraunces:opsz,wght@9..144,500;9..144,600", kind: "serif" },
  { name: "Playfair Display", stack: "'Playfair Display', Georgia, serif", spec: "Playfair+Display:wght@500;600;700", kind: "serif" },
  { name: "Newsreader", stack: "'Newsreader', Georgia, serif", spec: "Newsreader:wght@400;500;600", kind: "serif" },
  { name: "Spectral", stack: "'Spectral', Georgia, serif", spec: "Spectral:wght@400;500;600", kind: "serif" },
  { name: "Source Serif 4", stack: "'Source Serif 4', Georgia, serif", spec: "Source+Serif+4:wght@400;500;600", kind: "serif" },
  { name: "Lora", stack: "'Lora', Georgia, serif", spec: "Lora:wght@400;500;600", kind: "serif" },
  { name: "JetBrains Mono", stack: "'JetBrains Mono', monospace", spec: "JetBrains+Mono:wght@400;500", kind: "mono" },
];

export const FONT_NAMES = FONT_OPTIONS.map((f) => f.name);

// CJK fallback fonts (loaded globally, used as fallbacks so Chinese/Japanese/
// Korean text renders in a real webfont instead of the system default). Google
// Fonts subsets these by unicode-range so only used glyphs download.
const CJK_FONT_SPECS = ["Noto+Sans+SC:wght@400;500;700", "Noto+Serif+SC:wght@500;600;700"];

// Append a CJK fallback family before the generic family in a CSS font stack, so
// a Latin themed font is used for Latin glyphs and Noto SC for CJK glyphs.
export function withCJK(stack: string): string {
  const cjk = /sans-serif/.test(stack)
    ? "'Noto Sans SC'"
    : /serif/.test(stack)
      ? "'Noto Serif SC'"
      : "'Noto Sans SC'";
  return stack.replace(/,\s*(serif|sans-serif|monospace)\s*$/, `, ${cjk}, $1`);
}

// Map a font display name (from the AI designer) to a CSS stack. Falls back to a
// sensible default so a hallucinated name never breaks rendering.
export function fontStack(name: string | undefined, fallback = "sans"): string {
  const found = FONT_OPTIONS.find((f) => f.name.toLowerCase() === (name ?? "").toLowerCase());
  if (found) return found.stack;
  return FONT_OPTIONS.find((f) => f.kind === fallback)!.stack;
}

// Build a Google Fonts stylesheet URL covering every theme AND the font registry
// so theme swaps and AI-designed themes render instantly. Used in the root layout.
export function googleFontsHref(): string {
  const families = new Set<string>();
  for (const t of THEMES) for (const f of t.googleFonts) families.add(f);
  for (const f of FONT_OPTIONS) families.add(f.spec);
  for (const f of CJK_FONT_SPECS) families.add(f);
  const params = [...families].map((f) => `family=${f}`).join("&");
  return `https://fonts.googleapis.com/css2?${params}&display=swap`;
}
