import { describe, expect, it } from "vitest";
import { deckTheme, fontStack, getTheme, withCJK } from "./themes";

describe("themes", () => {
  it("getTheme falls back to the first theme for unknown ids", () => {
    expect(getTheme("does-not-exist").id).toBe(getTheme(undefined).id);
  });

  it("deckTheme uses the inline custom theme when present", () => {
    const custom = { ...getTheme("midnight"), id: "custom", name: "X", bg: "#123456" };
    expect(deckTheme({ theme: "custom", customTheme: custom }).bg).toBe("#123456");
    expect(deckTheme({ theme: "midnight" }).id).toBe("midnight");
  });

  it("withCJK inserts a CJK family before the generic family", () => {
    expect(withCJK("'Inter', system-ui, sans-serif")).toContain("'Noto Sans SC'");
    expect(withCJK("'Fraunces', Georgia, serif")).toContain("'Noto Serif SC'");
  });

  it("fontStack maps a known font name to its stack and falls back otherwise", () => {
    expect(fontStack("Inter")).toContain("Inter");
    expect(fontStack("Totally Made Up", "serif")).toMatch(/serif/);
  });
});
