// Capture README screenshots with Playwright.
//
//   1) start the app:        npm run dev   (or start.bat)
//   2) install Playwright:    npm i -D playwright && npx playwright install chromium
//   3) run:                   node scripts/screenshots.mjs
//
// Writes PNGs to docs/screenshots/. Seeds a demo deck into localStorage so the
// editor/present views look populated.

import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const OUT = "docs/screenshots";
mkdirSync(OUT, { recursive: true });

const deck = {
  id: "demo",
  title: "The Future of Solar Energy",
  subtitle: "How photovoltaics reshape the grid",
  theme: "midnight",
  transition: "rise",
  createdAt: Date.now(),
  slides: [
    { id: "s1", layout: "title", title: "The Future of Solar Energy", subtitle: "How photovoltaics reshape the grid" },
    { id: "s2", layout: "stat", title: "By the numbers", stats: [
      { value: "3x", label: "growth since 2020" },
      { value: "92%", label: "cost drop in a decade" },
      { value: "$1.2T", label: "projected 2030 market" },
    ] },
    { id: "s3", layout: "bullets", title: "Why it matters now", bullets: [
      "Module costs fell faster than any energy source in history",
      "Storage finally makes solar dispatchable",
      "Policy tailwinds in every major economy",
    ] },
    { id: "s4", layout: "two-column", title: "Before vs. after", columns: [
      { heading: "Yesterday", bullets: ["Expensive panels", "Daytime-only", "Niche adoption"] },
      { heading: "Today", bullets: ["Cheapest new power", "Paired with batteries", "Mainstream"] },
    ] },
    { id: "s5", layout: "chart", title: "Global capacity (GW)", chart: { type: "bar", data: [
      { label: "2018", value: 100 }, { label: "2020", value: 150 }, { label: "2022", value: 240 }, { label: "2024", value: 410 },
    ] } },
    { id: "s6", layout: "conclusion", title: "Key takeaways", bullets: [
      "Solar is now the default for new capacity",
      "Storage unlocks 24/7 clean power",
      "The next decade is about deployment, not invention",
    ] },
  ],
};

const seed = JSON.stringify({ state: { decks: { demo: deck } }, version: 0 });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.addInitScript(
  ([s]) => {
    localStorage.setItem("deckgen-store", s);
    localStorage.setItem("deckgen-locale", "en");
  },
  [seed],
);

async function shot(path, url, waitMs = 1600) {
  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(waitMs);
  await page.screenshot({ path });
  console.log("saved", path);
}

await shot(`${OUT}/home.png`, BASE);
await shot(`${OUT}/editor.png`, `${BASE}/editor/demo`);
await shot(`${OUT}/present.png`, `${BASE}/present/demo`);

await browser.close();
console.log("done");
