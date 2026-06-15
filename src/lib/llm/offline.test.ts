import { describe, expect, it } from "vitest";
import { OfflineProvider } from "./offline";

const p = new OfflineProvider();

function req(schemaName: string, user: string) {
  return { system: "", user, schema: {}, schemaName };
}

describe("OfflineProvider", () => {
  it("builds an outline with title + conclusion bookends", async () => {
    const out = (await p.generateJSON(
      req("deck_outline", "Topic / request: Solar power\nNumber of slides: about 6."),
    )) as { items: { layout: string; title: string }[] };
    expect(out.items.length).toBe(6);
    expect(out.items[0].layout).toBe("title");
    expect(out.items[out.items.length - 1].layout).toBe("conclusion");
  });

  it("expands an outline into slides matching the listed layouts", async () => {
    const user = [
      "Deck title: Solar power",
      "Approved outline (keep this order and these layouts):",
      "1. [title] Solar power — intro",
      "2. [stat] By the numbers — figures",
      "3. [conclusion] Wrap up — takeaways",
    ].join("\n");
    const deck = (await p.generateJSON(req("deck", user))) as {
      slides: { layout: string }[];
    };
    expect(deck.slides.map((s) => s.layout)).toEqual(["title", "stat", "conclusion"]);
  });

  it("returns 3 design directions with valid hex colors", async () => {
    const d = (await p.generateJSON(req("design_directions", "Topic: Solar power"))) as {
      directions: { bg: string; accent: string }[];
    };
    expect(d.directions.length).toBe(3);
    for (const dir of d.directions) {
      expect(dir.bg).toMatch(/^#[0-9a-f]{6}$/i);
      expect(dir.accent).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it("echoes the slide back on rewrite", async () => {
    const slide = { id: "x", layout: "bullets", title: "Hi", bullets: ["a"] };
    const user = `Instruction: shorten\n\nCurrent slide JSON:\n${JSON.stringify(slide)}\n\nReturn the revised slide.`;
    const out = (await p.generateJSON(req("slide_rewrite", user))) as { title: string };
    expect(out.title).toBe("Hi");
  });
});
