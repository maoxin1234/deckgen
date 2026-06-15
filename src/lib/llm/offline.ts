import type { JsonRequest, LLMProvider } from "./types";
import { SLIDE_LAYOUTS, type SlideLayout } from "../deck/schema";

// Deterministic, no-network provider. Lets the whole app run with zero config so
// users can try the editor/export/present flow before wiring up a model. It parses
// the same prompts the real providers receive (topic from the outline prompt,
// outline items from the deck prompt) and fills in templated, on-topic content.
export class OfflineProvider implements LLMProvider {
  readonly id = "offline";
  readonly label = "Offline (templates, no API key)";

  isAvailable(): boolean {
    return true; // always works
  }

  async generateJSON(req: JsonRequest): Promise<unknown> {
    if (req.schemaName.includes("design")) return this.buildDesign(req.user);
    if (req.schemaName.includes("slide")) return this.buildSlideRewrite(req.user);
    if (req.schemaName.includes("outline")) return this.buildOutline(req.user);
    return this.buildDeck(req.user);
  }

  // No-AI slide rewrite: echo the current slide back (lightly normalized). Keeps
  // the per-slide AI button functional in offline mode.
  private buildSlideRewrite(userPrompt: string) {
    const m = userPrompt.match(/Current slide JSON:\s*(\{[\s\S]*\})\s*\n/);
    if (m) {
      try {
        return JSON.parse(m[1]);
      } catch {
        /* fall through */
      }
    }
    return { layout: "bullets", title: "Slide", bullets: ["Point one", "Point two"] };
  }

  // Offline design directions: three hand-tuned, distinct palettes (no model).
  private buildDesign(userPrompt: string) {
    const topic = (userPrompt.match(/Topic:\s*(.+)/i)?.[1] ?? "your topic").trim();
    return {
      directions: [
        {
          name: "Midnight Focus",
          rationale: `A dark, modern look that keeps attention on ${topic}.`,
          dark: true,
          bg: "#0b1020",
          bgGradient: "radial-gradient(1200px 600px at 80% -10%, #1c2a52 0%, #0b1020 60%)",
          surface: "#161d36",
          text: "#eef1f8",
          muted: "#97a0bf",
          accent: "#6ea8fe",
          accent2: "#c08bff",
          border: "#26304f",
          fontHead: "Space Grotesk",
          fontBody: "Inter",
        },
        {
          name: "Warm Editorial",
          rationale: `A calm, print-inspired feel that lends ${topic} authority.`,
          dark: false,
          bg: "#f6f2e9",
          bgGradient: "linear-gradient(160deg, #faf7f0 0%, #f1e9da 100%)",
          surface: "#fffdf8",
          text: "#27211a",
          muted: "#6f6457",
          accent: "#b4502d",
          accent2: "#1f6f5c",
          border: "#e3d9c6",
          fontHead: "Fraunces",
          fontBody: "Newsreader",
        },
        {
          name: "Vivid Pitch",
          rationale: `A high-energy palette to make ${topic} feel exciting.`,
          dark: true,
          bg: "#1a1224",
          bgGradient: "linear-gradient(150deg, #2a1335 0%, #181024 55%, #20122a 100%)",
          surface: "#271a36",
          text: "#fdeef2",
          muted: "#c5a7c0",
          accent: "#ff7a59",
          accent2: "#ffd166",
          border: "#3a2748",
          fontHead: "Sora",
          fontBody: "Inter",
        },
      ],
    };
  }

  private buildOutline(userPrompt: string) {
    const topic = (userPrompt.match(/Topic \/ request:\s*(.+)/i)?.[1] ?? "Your topic").trim();
    const count = clamp(parseInt(userPrompt.match(/about\s+(\d+)/i)?.[1] ?? "8", 10), 4, 16);

    const middlePool: { layout: SlideLayout; title: (t: string) => string; summary: string }[] = [
      { layout: "bullets", title: (t) => `What is ${t}?`, summary: `Define ${topic} and frame why it matters.` },
      { layout: "stat", title: () => `By the numbers`, summary: `Key figures that set the scene.` },
      { layout: "two-column", title: () => `Before vs. after`, summary: `Contrast the old approach with the new one.` },
      { layout: "bullets", title: () => `How it works`, summary: `The core mechanism, step by step.` },
      { layout: "image-text", title: () => `A closer look`, summary: `Zoom in on one concrete example.` },
      { layout: "quote", title: () => `In their words`, summary: `A memorable perspective on ${topic}.` },
      { layout: "bullets", title: () => `Challenges`, summary: `The hard parts and trade-offs.` },
      { layout: "section", title: () => `Where this is going`, summary: `Transition into the outlook.` },
      { layout: "bullets", title: () => `Opportunities`, summary: `Concrete ways to take advantage.` },
      { layout: "stat", title: () => `Impact`, summary: `Quantify the upside.` },
    ];

    const items = [
      { layout: "title" as SlideLayout, title: topic, summary: `Title slide introducing ${topic}.` },
    ];
    const middleCount = count - 2;
    for (let i = 0; i < middleCount; i++) {
      const m = middlePool[i % middlePool.length];
      items.push({ layout: m.layout, title: m.title(topic), summary: m.summary });
    }
    items.push({
      layout: "conclusion" as SlideLayout,
      title: `Key takeaways`,
      summary: `Summarize and end with a call to action.`,
    });

    return {
      title: topic,
      subtitle: `An introduction to ${topic}`,
      theme: "midnight",
      items,
    };
  }

  private buildDeck(userPrompt: string) {
    const title = (userPrompt.match(/Deck title:\s*(.+)/i)?.[1] ?? "Presentation").trim();
    const subtitle = userPrompt.match(/Deck subtitle:\s*(.+)/i)?.[1]?.trim();
    const itemRe = /^\s*\d+\.\s*\[(.+?)\]\s*(.+?)\s+[—–-]\s+(.+)$/gm;
    const slides: Record<string, unknown>[] = [];
    let m: RegExpExecArray | null;
    while ((m = itemRe.exec(userPrompt)) !== null) {
      const layout = (SLIDE_LAYOUTS as readonly string[]).includes(m[1])
        ? (m[1] as SlideLayout)
        : "bullets";
      slides.push(this.buildSlide(layout, m[2].trim(), m[3].trim(), title));
    }
    if (slides.length === 0) {
      slides.push(this.buildSlide("title", title, "Overview", title));
    }
    return { title, subtitle, slides };
  }

  private buildSlide(layout: SlideLayout, title: string, summary: string, deckTitle: string) {
    const notes = `Talk through "${title}". ${summary} Keep it concrete and connect it back to the audience.`;
    const base: Record<string, unknown> = { layout, title, notes };
    switch (layout) {
      case "title":
        return { layout, title, subtitle: summary, notes, imagePrompt: `A bold cover visual for ${deckTitle}` };
      case "section":
        return { layout, title, subtitle: summary, notes, imagePrompt: `An abstract divider image for ${title}` };
      case "quote":
        return {
          layout,
          quote: `"${summary}"`,
          attribution: "— Industry perspective",
          notes,
        };
      case "stat":
        return {
          ...base,
          stats: [
            { value: "3x", label: "faster than before" },
            { value: "92%", label: "would recommend" },
            { value: "$1.2M", label: "saved annually" },
          ],
        };
      case "two-column":
        return {
          ...base,
          columns: [
            { heading: "Before", bullets: ["Manual and slow", "Hard to scale", "Error prone"] },
            { heading: "After", bullets: ["Automated", "Scales easily", "Reliable"] },
          ],
        };
      case "image-text":
        return {
          ...base,
          body: `${summary} This is where a concrete example brings the idea to life.`,
          imagePrompt: `An illustrative image for ${title}`,
        };
      case "conclusion":
        return {
          ...base,
          bullets: [
            `${deckTitle} matters because it changes outcomes`,
            "Start small and iterate",
            "Measure impact and share results",
          ],
        };
      case "bullets":
      default:
        return {
          ...base,
          bullets: [
            `${summary}`,
            "A second supporting point",
            "A third point with a concrete detail",
          ],
        };
    }
  }
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Number.isFinite(n) ? n : lo));
}
