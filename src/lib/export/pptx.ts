import type PptxGenJSType from "pptxgenjs";
import type { Deck, Slide } from "../deck/schema";
import { deckTheme, type Theme } from "../deck/themes";

// Client-side PPTX export using pptxgenjs. Each slide layout maps to native
// PowerPoint shapes/text so the result is fully editable in PowerPoint/Keynote.
// Colors come straight from the deck theme.

const hex = (c: string) => c.replace("#", "").toUpperCase();

export async function exportDeckToPptx(deck: Deck): Promise<void> {
  // Dynamic import keeps pptxgenjs out of the initial bundle.
  const mod = await import("pptxgenjs");
  const PptxGenJS = (mod.default ?? mod) as typeof PptxGenJSType;
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: "DG", width: 13.333, height: 7.5 });
  pptx.layout = "DG";

  const theme = deckTheme(deck);
  for (const slide of deck.slides) {
    const s = pptx.addSlide();
    s.background = { color: hex(theme.bg) };
    renderSlide(pptx, s, slide, theme);
    if (slide.notes) s.addNotes(slide.notes);
  }

  const safe = (deck.title || "deck").replace(/[^\w一-龥- ]+/g, "").slice(0, 60) || "deck";
  await pptx.writeFile({ fileName: `${safe}.pptx` });
}

type PptxSlide = ReturnType<PptxGenJSType["addSlide"]>;

function renderSlide(pptx: PptxGenJSType, s: PptxSlide, slide: Slide, t: Theme) {
  const text = hex(t.text);
  const muted = hex(t.muted);
  const accent = hex(t.accent);
  const accent2 = hex(t.accent2);
  const M = 0.9; // margin in inches
  const W = 13.333 - M * 2;

  switch (slide.layout) {
    case "title":
      s.addShape("rect", { x: M, y: 2.4, w: 0.9, h: 0.08, fill: { color: accent } });
      s.addText(slide.title ?? "", {
        x: M, y: 2.7, w: W, h: 1.8, fontFace: face(t), fontSize: 54, bold: true, color: text,
      });
      if (slide.subtitle)
        s.addText(slide.subtitle, { x: M, y: 4.5, w: W, h: 1, fontSize: 22, color: muted });
      break;

    case "section":
      s.addText("SECTION", { x: M, y: 2.5, w: W, h: 0.4, fontSize: 13, bold: true, color: accent, charSpacing: 3 });
      s.addText(slide.title ?? "", { x: M, y: 3.0, w: W, h: 1.4, fontFace: face(t), fontSize: 44, bold: true, color: text });
      if (slide.subtitle)
        s.addText(slide.subtitle, { x: M, y: 4.4, w: W, h: 1, fontSize: 20, color: muted });
      break;

    case "bullets":
    case "conclusion":
      heading(s, slide.title ?? "", t);
      s.addText(
        (slide.bullets ?? []).map((b) => ({ text: b, options: { bullet: { indent: 18 }, color: text, fontSize: 20, paraSpaceAfter: 12 } })),
        { x: M, y: 2.0, w: W, h: 4.8, fontFace: faceBody(t) },
      );
      break;

    case "two-column": {
      heading(s, slide.title ?? "", t);
      const cols = (slide.columns ?? []).slice(0, 2);
      const colW = (W - 0.5) / 2;
      cols.forEach((c, i) => {
        const x = M + i * (colW + 0.5);
        s.addShape("roundRect", { x, y: 2.0, w: colW, h: 4.6, fill: { color: hex(t.surface) }, line: { color: hex(t.border), width: 1 }, rectRadius: 0.12 });
        s.addText(c.heading, { x: x + 0.3, y: 2.25, w: colW - 0.6, h: 0.6, fontSize: 20, bold: true, color: i === 0 ? accent : accent2, fontFace: face(t) });
        s.addText(
          c.bullets.map((b) => ({ text: b, options: { bullet: { indent: 16 }, color: text, fontSize: 16, paraSpaceAfter: 8 } })),
          { x: x + 0.3, y: 2.95, w: colW - 0.6, h: 3.5, fontFace: faceBody(t) },
        );
      });
      break;
    }

    case "quote":
      s.addText("“", { x: M, y: 1.4, w: 2, h: 1.6, fontSize: 120, color: accent, fontFace: face(t) });
      s.addText(stripQuotes(slide.quote ?? ""), { x: M, y: 2.9, w: W, h: 2.4, fontSize: 34, italic: true, color: text, fontFace: face(t) });
      if (slide.attribution)
        s.addText(slide.attribution, { x: M, y: 5.4, w: W, h: 0.6, fontSize: 18, color: muted });
      break;

    case "stat": {
      heading(s, slide.title ?? "", t);
      const stats = (slide.stats ?? []).slice(0, 4);
      const n = Math.max(stats.length, 1);
      const cellW = W / n;
      stats.forEach((st, i) => {
        const x = M + i * cellW;
        s.addText(st.value, { x, y: 2.8, w: cellW - 0.3, h: 1.2, fontSize: 54, bold: true, color: i % 2 === 0 ? accent : accent2, fontFace: face(t) });
        s.addText(st.label, { x, y: 4.0, w: cellW - 0.3, h: 1, fontSize: 16, color: muted });
      });
      break;
    }

    case "chart": {
      heading(s, slide.title ?? "", t);
      const data = slide.chart?.data ?? [];
      const addChart = s.addChart as unknown as (type: unknown, data: unknown, opts: unknown) => void;
      addChart(
        pptx.ChartType.bar,
        [{ name: slide.title ?? "Data", labels: data.map((d) => d.label), values: data.map((d) => d.value) }],
        {
          x: M,
          y: 2.0,
          w: W,
          h: 4.6,
          barDir: "col",
          chartColors: [accent, accent2],
          showLegend: false,
          showValue: true,
          dataLabelColor: text,
          catAxisLabelColor: muted,
          valAxisHidden: true,
        },
      );
      break;
    }

    case "timeline": {
      heading(s, slide.title ?? "", t);
      const items = (slide.timeline ?? []).slice(0, 6);
      items.forEach((it, i) => {
        const y = 2.0 + i * 0.82;
        s.addText(it.when, { x: M, y, w: 2.4, h: 0.7, fontSize: 16, bold: true, color: accent, fontFace: face(t) });
        s.addText(it.detail ? `${it.title} — ${it.detail}` : it.title, {
          x: M + 2.6,
          y,
          w: W - 2.6,
          h: 0.7,
          fontSize: 16,
          color: text,
          fontFace: faceBody(t),
        });
      });
      break;
    }

    case "image-text":
      heading(s, slide.title ?? "", t);
      if (slide.body)
        s.addText(slide.body, { x: M, y: 2.1, w: W * 0.55, h: 4, fontSize: 20, color: text, fontFace: faceBody(t) });
      if (slide.imageUrl) {
        s.addImage({
          path: slide.imageUrl,
          x: M + W * 0.62,
          y: 1.9,
          w: W * 0.38,
          h: 4.6,
          sizing: { type: "cover", w: W * 0.38, h: 4.6 },
        });
      } else {
        s.addShape("roundRect", { x: M + W * 0.62, y: 1.9, w: W * 0.38, h: 4.6, fill: { color: hex(t.surface) }, line: { color: hex(t.border), width: 1 }, rectRadius: 0.15 });
        s.addText(slide.imagePrompt ? `🖼  ${slide.imagePrompt}` : "Image", { x: M + W * 0.62, y: 3.8, w: W * 0.38, h: 1, fontSize: 13, color: muted, align: "center" });
      }
      break;

    default:
      heading(s, slide.title ?? "", t);
  }
}

function heading(s: PptxSlide, title: string, t: Theme) {
  s.addText(title, { x: 0.9, y: 0.7, w: 13.333 - 1.8, h: 1.1, fontSize: 30, bold: true, color: hex(t.text), fontFace: face(t) });
}

function face(t: Theme): string {
  return firstFamily(t.fontHead);
}
function faceBody(t: Theme): string {
  return firstFamily(t.fontBody);
}
function firstFamily(stack: string): string {
  const first = stack.split(",")[0].trim().replace(/['"]/g, "");
  return first || "Arial";
}
function stripQuotes(s: string): string {
  return s.replace(/^["“”']+|["“”']+$/g, "");
}
