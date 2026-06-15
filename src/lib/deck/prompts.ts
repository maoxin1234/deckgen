// System/user prompts for the two generation stages. Kept separate from the
// provider code so they're easy to tune. Prompts are written to be model-agnostic
// (Claude / OpenAI / local) and to keep output strictly inside the JSON schema.

import { THEMES, FONT_NAMES } from "./themes";
import { SLIDE_LAYOUTS, type GenerateOptions, type Outline } from "./schema";

const themeList = THEMES.map((t) => `- ${t.id}: ${t.name}${t.dark ? " (dark)" : ""}`).join("\n");
const layoutGuide = `Available slide layouts and when to use them:
- title: opening slide. Use once, first. Fields: title, subtitle.
- section: a divider that introduces a new part. Fields: title, subtitle.
- bullets: a heading with 3-5 concise bullet points. Fields: title, bullets.
- two-column: compare/contrast or two related groups. Fields: title, columns[2] (each: heading, bullets).
- quote: a single memorable quote. Fields: quote, attribution.
- stat: 1-4 striking numbers. Fields: title, stats[] (each: value, label).
- chart: data that's clearer as a bar chart. Fields: title, chart {data:[{label, value (number)}]}.
- timeline: a sequence of milestones/phases. Fields: title, timeline[] (each: when, title, detail).
- image-text: a point that benefits from a visual. Fields: title, body, imagePrompt.
- conclusion: closing takeaways / call to action. Fields: title, bullets.`;

export function outlineSystemPrompt(): string {
  return `You are a world-class presentation designer. You turn a topic into a tight, well-structured slide outline.

${layoutGuide}

Theme ids you may suggest:
${themeList}

Rules:
- Open with a "title" slide and end with a "conclusion" slide.
- Vary the layouts so the deck has rhythm — do not make every slide "bullets".
- Each slide covers ONE idea. Titles are specific and punchy, not generic ("Why latency kills conversions", not "Overview").
- Respond with JSON only, matching the provided schema. No prose, no markdown fences.`;
}

export function outlineUserPrompt(opts: GenerateOptions): string {
  const count = opts.slideCount ?? 8;
  const lines = [
    `Topic / request: ${opts.prompt}`,
    `Number of slides: about ${count}.`,
  ];
  if (opts.audience) lines.push(`Audience: ${opts.audience}.`);
  if (opts.tone) lines.push(`Tone: ${opts.tone}.`);
  if (opts.language) lines.push(`Write ALL content in: ${opts.language}.`);
  if (opts.theme) lines.push(`Preferred theme id: ${opts.theme}.`);
  lines.push(`Produce an outline with ~${count} slides.`);
  return lines.join("\n");
}

export function deckSystemPrompt(): string {
  return `You are a world-class presentation writer. You expand an approved outline into fully written slides.

${layoutGuide}

Writing rules:
- Fill in the fields appropriate to each slide's layout (see above). Keep the layout the outline specifies.
- Bullets: at most 5 per slide, each a short phrase (no trailing period), no nested bullets.
- body: 1 short paragraph (<= 40 words).
- stats: invent plausible, clearly-illustrative figures only when the topic supports them; keep values short ("3x", "92%", "$1.2B").
- Always include concise speaker "notes" (2-3 sentences) for every slide.
- Always include an "imagePrompt" describing a fitting visual for image-text, title and section slides.
- Be concrete and specific. Avoid filler like "In today's world" or "It is important to note".
- Allowed layout values: ${SLIDE_LAYOUTS.join(", ")}.
- Respond with JSON only matching the schema. No prose, no markdown fences.`;
}

export function deckUserPrompt(outline: Outline, opts: GenerateOptions): string {
  const lines = [
    `Deck title: ${outline.title}`,
    outline.subtitle ? `Deck subtitle: ${outline.subtitle}` : "",
    "",
    "Approved outline (keep this order and these layouts):",
    ...outline.items.map(
      (it, i) => `${i + 1}. [${it.layout}] ${it.title} — ${it.summary}`,
    ),
  ];
  if (opts.language) lines.push("", `Write ALL content in: ${opts.language}.`);
  if (opts.tone) lines.push(`Tone: ${opts.tone}.`);
  if (opts.audience) lines.push(`Audience: ${opts.audience}.`);
  lines.push("", "Return one fully written slide per outline item, in order.");
  return lines.filter(Boolean).join("\n");
}

// ---- Single-slide rewrite / regenerate ----

export function slideRewriteSystemPrompt(): string {
  return `You revise a single presentation slide. You receive the current slide as JSON and an instruction, and you return ONE improved slide as JSON.

${layoutGuide}

Rules:
- Keep the same "layout" unless the instruction clearly asks to change it.
- Fill only the fields appropriate to the layout; keep bullets <= 5 and concise.
- Preserve the slide's intent; apply the instruction faithfully.
- Always include concise speaker "notes".
- Respond with JSON only matching the schema. No prose, no markdown fences.`;
}

export function slideRewriteUserPrompt(
  slide: unknown,
  instruction: string,
  deckTitle: string,
  language?: string,
): string {
  const lines = [
    `Deck: ${deckTitle}`,
    `Instruction: ${instruction}`,
    language ? `Write content in: ${language}.` : "",
    "",
    "Current slide JSON:",
    JSON.stringify(slide),
    "",
    "Return the revised slide.",
  ];
  return lines.filter(Boolean).join("\n");
}

// ---- Design-intelligence stage: the model designs the *look*, not the text ----

export function designSystemPrompt(count: number): string {
  return `You are a senior brand and presentation designer. Given a topic, you propose ${count} DISTINCT visual directions for a slide deck.

Each direction is a complete theme: a cohesive color palette and a font pairing, chosen to fit the topic's mood and audience.

Hard rules:
- Make the ${count} directions genuinely different from each other (e.g. a dark editorial one, a light minimal one, a vivid energetic one) — not three shades of the same idea.
- Ensure strong contrast: body text must be clearly readable on the background. Dark themes => light text on dark bg; light themes => dark text on light bg.
- "accent" and "accent2" are vivid highlight colors used for emphasis; keep them distinct from text and background.
- Avoid generic, overused AI aesthetics (no default purple-to-blue gradient on white, no Inter-on-everything by reflex). Give each direction a real point of view fitting the topic.
- All colors are hex strings with a leading '#'.
- "fontHead" and "fontBody" MUST be chosen from this exact list: ${FONT_NAMES.join(", ")}.
- Pair fonts tastefully (e.g. a serif display with a clean sans body).
- "bgGradient" is optional CSS (e.g. "linear-gradient(...)"); include it only when it improves the look, otherwise omit.
- Give each direction a short evocative "name" and a one-sentence "rationale" tying it to the topic.
- Respond with JSON only matching the schema. No prose, no markdown fences.`;
}

export function designUserPrompt(topic: string, slideTitles: string[]): string {
  const lines = [`Topic: ${topic}`];
  if (slideTitles.length) {
    lines.push("Slides in the deck:", ...slideTitles.slice(0, 16).map((t) => `- ${t}`));
  }
  lines.push("", "Propose the visual directions now.");
  return lines.join("\n");
}
