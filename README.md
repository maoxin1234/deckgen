# DeckGen — open-source AI presentation maker

An open-source, self-hostable alternative to [Gamma](https://gamma.app). Describe a
topic, review the AI-generated outline, then edit, theme, present and export — all
from one Next.js app.

> Works with **Claude**, **OpenAI / OpenAI-compatible** APIs, or a **local model via
> Ollama** — and ships with an **offline template mode** so the whole app runs with
> zero configuration.

## Screenshots

| Studio (prompt → outline) | Editor | Present mode |
| --- | --- | --- |
| ![Studio](docs/screenshots/home.png) | ![Editor](docs/screenshots/editor.png) | ![Present](docs/screenshots/present.png) |

<sub>Regenerate with `npm run shots` (requires `npm i -D playwright && npx playwright install chromium` and a running dev server).</sub>

## Features

- **Prompt → outline → deck.** Two-stage generation (Gamma-style): the model drafts
  an editable outline, you tweak it, then it writes the full slides.
- **Multi-provider LLM layer.** Claude (default), plus OpenAI, Gemini, DeepSeek,
  Moonshot (Kimi), Zhipu (GLM), Qwen, Mistral, Groq, OpenRouter, any custom
  OpenAI-compatible endpoint, local Ollama — or an offline deterministic generator.
  Auto-detected from env, or pick per-generation in the UI.
- **AI design layer.** The model designs the *look*, not just the text: it proposes
  distinct theme directions (palette + font pairing) tailored to your topic. Runs
  through whichever provider you pick.
- **Per-slide AI.** Rewrite / shorten / expand / regenerate any single slide, or give
  a free-text instruction — without touching the rest of the deck.
- **Visual editor.** Layout-aware inspector with live preview, **drag-to-reorder**,
  duplicate / delete, **undo/redo** (Ctrl+Z / Ctrl+Shift+Z), responsive down to tablet.
- **10 slide layouts.** title, section, bullets, two-column, quote, stat, **chart
  (bar)**, **timeline**, image-text, conclusion — the generator varies them for rhythm.
- **Content auto-fit.** Long content shrinks to fit instead of clipping.
- **CJK ready.** Chinese / Japanese / Korean text renders in bundled Noto fallbacks,
  not the system default.
- **7 themes** (including a Claude-inspired one) + AI-designed custom themes.
- **AI images.** Generate a slide image from its description (OpenAI images), or
  paste any image URL. Generated images are stored server-side and served by URL.
- **Present mode + animations.** Fullscreen nav, entrance animations (none / fade /
  slide / rise), and a **presenter view** (`P`) with next-slide preview, speaker
  notes and a timer. `F` fullscreen, `N` notes.
- **Accounts.** Email + password sign-in (scrypt-hashed, DB-backed sessions, httpOnly
  cookies), or **one-click guest login** with full, unrestricted access — guests can
  later upgrade to a permanent account and keep their decks. Cloud decks are private
  to their owner; sharing is owner-controlled.
- **Cloud save & share links.** Save decks to the server and open them by URL on any
  device; one-click **read-only share links** (`/s/<token>`) anyone can view & present.
- **Localized UI** (English / 中文 / 日本語 / Español) with an in-app switcher,
  independent of the deck's content language. CJK-ready fonts.
- **Export.** Native **.pptx** (editable in PowerPoint/Keynote, with real bar charts
  and images via `pptxgenjs`) and **PDF** (print route → "Save as PDF").
- **Self-host friendly.** Zero-config **SQLite** by default (or Postgres via
  `DATABASE_URL`); stateless generation; built-in per-IP **rate limiting**.

## Quick start

**One-click** (installs deps, creates `.env.local`, starts the server, opens the browser):

- **Windows**: double-click `start.bat` (or `start.bat prod` for a production build)
- **macOS / Linux**: `./start.sh` (or `./start.sh prod`)

**Manual**:

```bash
npm install
cp .env.example .env.local   # optional — see "Models" below
npm run dev                  # http://localhost:3000
```

With **no API keys**, DeckGen runs in offline template mode: outlines/decks are
generated from templates, and the full editor / themes / present / export flow works.
Add a key to get real AI-written content.

## Models

Configure one or more providers in `.env.local` (see `.env.example`). Priority when
auto-selecting: Claude → OpenAI → Ollama → offline.

| Provider | Enable with | Notes |
| --- | --- | --- |
| **Claude** (default) | `ANTHROPIC_API_KEY` | `ANTHROPIC_MODEL` (default `claude-opus-4-8`). Structured outputs + prompt caching. |
| **OpenAI** | `OPENAI_API_KEY` | `OPENAI_MODEL`, `OPENAI_BASE_URL`. |
| **Gemini** | `GEMINI_API_KEY` | OpenAI-compatible endpoint. |
| **DeepSeek / Kimi / GLM / Qwen** | `DEEPSEEK_API_KEY` / `MOONSHOT_API_KEY` / `ZHIPU_API_KEY` / `DASHSCOPE_API_KEY` | All OpenAI-compatible. |
| **Mistral / Groq / OpenRouter** | `MISTRAL_API_KEY` / `GROQ_API_KEY` / `OPENROUTER_API_KEY` | All OpenAI-compatible. |
| **Custom endpoint** | `CUSTOM_LLM_BASE_URL` + `CUSTOM_LLM_API_KEY` | Any OpenAI-compatible gateway / vLLM / LM Studio. |
| **Ollama (local)** | `OLLAMA_MODEL` | `OLLAMA_HOST` (default `http://localhost:11434`). No key needed. |
| **Offline** | — | Always available, no network. |

Every provider is used for **both** text generation and the AI design layer. The
OpenAI-compatible providers degrade gracefully across vendors (json_schema →
json_object → plain; `max_tokens` ↔ `max_completion_tokens`). Force a default with
`LLM_PROVIDER=<id>`.

## Accounts, persistence & sharing

- **Default storage: SQLite** (Node's built-in `node:sqlite`), file at
  `data/deckgen.db`. No setup, no native deps. Override with `DECKGEN_DB_PATH`.
- **Postgres**: set `DATABASE_URL=postgres://…` to switch backends (same schema).
- **Accounts**: email + password, or **guest login** (anonymous account, full access).
  Passwords are scrypt-hashed; sessions are random tokens in the DB, held in an
  httpOnly cookie. No external auth provider needed. Guests can **upgrade** (add an
  email + password) without losing their decks.
- **Cloud save** (☁, requires sign-in): saves the deck and enables autosave. Decks
  are private to their owner; open them by URL on any device after signing in.
- **Share** (requires sign-in): creates an immutable read-only snapshot at
  `/s/<token>` — anyone with the link can view and present it (no account needed to view).

Decks also work fully offline in the browser (localStorage); the database is only
needed for accounts, cloud save, sharing and AI-image storage.

## Testing

```bash
npm test     # vitest: JSON extraction, offline generation, theme helpers
```

## How it works

```
Prompt ─▶ /api/generate/outline ─▶ Outline (editable)
                                       │
            (review & tweak in UI)     ▼
                       /api/generate/deck ─▶ Deck JSON ─▶ localStorage ─▶ /editor/[id]
                                                                              │
                                                        ┌─────────────────────┼───────────────┐
                                                   /present/[id]          PPTX export      /print/[id] (PDF)
```

## Project structure

```
src/
  app/
    page.tsx                  # studio (prompt → outline → deck)
    editor/[id]/page.tsx      # editor
    present/[id]/page.tsx     # fullscreen present
    print/[id]/page.tsx       # print-to-PDF view
    api/generate/{outline,deck}/route.ts
    api/providers/route.ts
  lib/
    deck/{schema,themes,prompts,generate}.ts        # domain model + generation
    llm/{index,anthropic,openai,ollama,offline}.ts  # provider abstraction
    export/pptx.ts            # PowerPoint export
    store.ts                  # client deck store (zustand + localStorage)
  components/
    SlideView.tsx             # renders any slide/theme (canvas, thumbs, present, print)
    Studio.tsx, ThemePicker.tsx, PresentView.tsx, PrintView.tsx
    editor/{EditorShell,Inspector}.tsx
```

## Tech

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 · Zustand · Zod ·
pptxgenjs · `@anthropic-ai/sdk` / `openai`.

## Roadmap ideas

Done recently: multi-vendor models, AI design layer, per-slide AI, undo/redo,
drag-to-reorder, chart + timeline layouts, content auto-fit, CJK fonts, presenter
view, rate limiting, tests, **SQLite/Postgres persistence + share links**, **AI image
generation**, **present-mode animations**, **UI localization (en/zh/ja/es)**,
**accounts + per-user private decks**.

Still open:
- OAuth / SSO sign-in and password reset (email + password works today).
- PPTX export of entrance animations (pptxgenjs has no animation API; present mode
  animates in-app).
- Inline (on-canvas) text editing; more layouts and richer chart types.
- Finish i18n coverage of the editor inspector (home, present & share are localized).

## License

MIT — use it, fork it, ship it.
