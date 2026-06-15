"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { nanoid } from "nanoid";
import type { Deck, Slide, SlideLayout } from "./deck/schema";
import type { Theme } from "./deck/themes";

// Client-side deck store. Decks are persisted to localStorage so there's no
// database to run — generation is stateless on the server, editing is local.

const HISTORY_CAP = 60;

interface DeckState {
  decks: Record<string, Deck>;
  hydrated: boolean;
  _past: Record<string, Deck>[];
  _future: Record<string, Deck>[];
  saveDeck: (deck: Deck) => void;
  getDeck: (id: string) => Deck | undefined;
  deleteDeck: (id: string) => void;
  duplicateDeck: (id: string) => string | undefined;
  setDeckMeta: (id: string, patch: Partial<Pick<Deck, "title" | "subtitle">>) => void;
  setTheme: (id: string, theme: string) => void;
  setCustomTheme: (id: string, theme: Theme) => void;
  setTransition: (id: string, transition: Deck["transition"]) => void;
  setCloud: (id: string, cloud: boolean) => void;
  updateSlide: (deckId: string, slideId: string, patch: Partial<Slide>) => void;
  replaceSlide: (deckId: string, slide: Slide) => void;
  addSlide: (deckId: string, afterSlideId?: string, layout?: SlideLayout) => string | undefined;
  duplicateSlide: (deckId: string, slideId: string) => string | undefined;
  removeSlide: (deckId: string, slideId: string) => void;
  moveSlide: (deckId: string, slideId: string, dir: -1 | 1) => void;
  moveSlideTo: (deckId: string, slideId: string, toIndex: number) => void;
  undo: () => void;
  redo: () => void;
}

function emptySlide(layout: SlideLayout): Slide {
  const base: Slide = { id: nanoid(8), layout, title: "New slide" };
  switch (layout) {
    case "title":
    case "section":
      return { ...base, subtitle: "Subtitle" };
    case "bullets":
    case "conclusion":
      return { ...base, bullets: ["First point", "Second point", "Third point"] };
    case "two-column":
      return {
        ...base,
        columns: [
          { heading: "Column A", bullets: ["Point"] },
          { heading: "Column B", bullets: ["Point"] },
        ],
      };
    case "quote":
      return { id: base.id, layout, quote: "A memorable quote.", attribution: "— Source" };
    case "stat":
      return { ...base, stats: [{ value: "100%", label: "label" }] };
    case "chart":
      return {
        ...base,
        chart: {
          type: "bar",
          data: [
            { label: "A", value: 30 },
            { label: "B", value: 55 },
            { label: "C", value: 80 },
          ],
        },
      };
    case "timeline":
      return {
        ...base,
        timeline: [
          { when: "Phase 1", title: "Kickoff", detail: "" },
          { when: "Phase 2", title: "Build", detail: "" },
        ],
      };
    case "image-text":
      return { ...base, body: "Describe the point here.", imagePrompt: "An illustrative image" };
    default:
      return base;
  }
}

// Apply a change to one deck AND record the previous state for undo. Every
// editing mutation goes through here, so undo/redo "just works".
function withDeck(
  state: DeckState,
  id: string,
  fn: (deck: Deck) => Deck,
): Partial<DeckState> {
  const deck = state.decks[id];
  if (!deck) return {};
  return {
    decks: { ...state.decks, [id]: fn(deck) },
    _past: [...state._past, state.decks].slice(-HISTORY_CAP),
    _future: [],
  };
}

export const useDeckStore = create<DeckState>()(
  persist(
    (set, get) => ({
      decks: {},
      hydrated: false,
      _past: [],
      _future: [],

      saveDeck: (deck) => set((s) => ({ decks: { ...s.decks, [deck.id]: deck } })),
      getDeck: (id) => get().decks[id],
      deleteDeck: (id) =>
        set((s) => {
          const next = { ...s.decks };
          delete next[id];
          return { decks: next };
        }),
      duplicateDeck: (id) => {
        const src = get().decks[id];
        if (!src) return undefined;
        const newId = nanoid(10);
        const copy: Deck = {
          ...src,
          id: newId,
          title: `${src.title} (copy)`,
          createdAt: Date.now(),
          cloud: false,
          slides: src.slides.map((sl) => ({ ...sl, id: nanoid(8) })),
        };
        set((s) => ({ decks: { ...s.decks, [newId]: copy } }));
        return newId;
      },

      setDeckMeta: (id, patch) => set((s) => withDeck(s, id, (d) => ({ ...d, ...patch }))),
      // Selecting a named preset clears any AI-designed custom theme.
      setTheme: (id, theme) =>
        set((s) => withDeck(s, id, (d) => ({ ...d, theme, customTheme: undefined }))),
      setCustomTheme: (id, theme) =>
        set((s) => withDeck(s, id, (d) => ({ ...d, theme: "custom", customTheme: theme }))),
      setTransition: (id, transition) => set((s) => withDeck(s, id, (d) => ({ ...d, transition }))),
      // Not history-tracked (it's a sync flag, not an edit).
      setCloud: (id, cloud) =>
        set((s) => (s.decks[id] ? { decks: { ...s.decks, [id]: { ...s.decks[id], cloud } } } : {})),

      updateSlide: (deckId, slideId, patch) =>
        set((s) =>
          withDeck(s, deckId, (d) => ({
            ...d,
            slides: d.slides.map((sl) => (sl.id === slideId ? { ...sl, ...patch } : sl)),
          })),
        ),

      // Replace a whole slide (used by AI rewrite, which may add/remove fields).
      replaceSlide: (deckId, slide) =>
        set((s) =>
          withDeck(s, deckId, (d) => ({
            ...d,
            slides: d.slides.map((sl) => (sl.id === slide.id ? slide : sl)),
          })),
        ),

      addSlide: (deckId, afterSlideId, layout = "bullets") => {
        const slide = emptySlide(layout);
        set((s) =>
          withDeck(s, deckId, (d) => {
            const idx = afterSlideId
              ? d.slides.findIndex((sl) => sl.id === afterSlideId)
              : d.slides.length - 1;
            const slides = [...d.slides];
            slides.splice(idx + 1, 0, slide);
            return { ...d, slides };
          }),
        );
        return slide.id;
      },

      duplicateSlide: (deckId, slideId) => {
        const newId = nanoid(8);
        set((s) =>
          withDeck(s, deckId, (d) => {
            const idx = d.slides.findIndex((sl) => sl.id === slideId);
            if (idx === -1) return d;
            const copy = { ...d.slides[idx], id: newId };
            const slides = [...d.slides];
            slides.splice(idx + 1, 0, copy);
            return { ...d, slides };
          }),
        );
        return newId;
      },

      removeSlide: (deckId, slideId) =>
        set((s) =>
          withDeck(s, deckId, (d) => ({
            ...d,
            slides: d.slides.length > 1 ? d.slides.filter((sl) => sl.id !== slideId) : d.slides,
          })),
        ),

      moveSlide: (deckId, slideId, dir) =>
        set((s) =>
          withDeck(s, deckId, (d) => {
            const idx = d.slides.findIndex((sl) => sl.id === slideId);
            const target = idx + dir;
            if (idx === -1 || target < 0 || target >= d.slides.length) return d;
            const slides = [...d.slides];
            [slides[idx], slides[target]] = [slides[target], slides[idx]];
            return { ...d, slides };
          }),
        ),

      // Move a slide to an absolute index (used by drag-and-drop reordering).
      moveSlideTo: (deckId, slideId, toIndex) =>
        set((s) =>
          withDeck(s, deckId, (d) => {
            const from = d.slides.findIndex((sl) => sl.id === slideId);
            if (from === -1) return d;
            const slides = [...d.slides];
            const [moved] = slides.splice(from, 1);
            const clamped = Math.max(0, Math.min(toIndex, slides.length));
            slides.splice(clamped, 0, moved);
            return { ...d, slides };
          }),
        ),

      undo: () =>
        set((s) => {
          if (!s._past.length) return {};
          const prev = s._past[s._past.length - 1];
          return { decks: prev, _past: s._past.slice(0, -1), _future: [s.decks, ...s._future].slice(0, HISTORY_CAP) };
        }),
      redo: () =>
        set((s) => {
          if (!s._future.length) return {};
          const next = s._future[0];
          return { decks: next, _future: s._future.slice(1), _past: [...s._past, s.decks].slice(-HISTORY_CAP) };
        }),
    }),
    {
      name: "deckgen-store",
      storage: createJSONStorage(() =>
        typeof window !== "undefined"
          ? window.localStorage
          : ({ getItem: () => null, setItem: () => {}, removeItem: () => {} } as unknown as Storage),
      ),
      partialize: (s) => ({ decks: s.decks }),
      onRehydrateStorage: () => (state) => {
        if (state) state.hydrated = true;
      },
    },
  ),
);
