import type { Deck } from "../deck/schema";

// Persistence abstraction. Two adapters implement it: SQLite (default, file-based,
// zero-config) and Postgres (when DATABASE_URL is set). Routes only see this
// interface, so swapping backends needs no other changes.

export interface DeckMeta {
  id: string;
  title: string;
  updatedAt: number;
}

export interface StoredImage {
  mime: string;
  bytes: Uint8Array;
}

export interface User {
  id: string;
  email: string;
  createdAt: number;
  guest: boolean; // anonymous account (full access, no credentials)
}

export interface Session {
  userId: string;
  expiresAt: number;
}

export interface DeckStore {
  init(): Promise<void>;
  // Decks are owned by a user.
  upsertDeck(deck: Deck, ownerId: string): Promise<void>;
  getDeck(id: string): Promise<Deck | null>;
  ownerOf(id: string): Promise<string | null>;
  listDecks(ownerId: string): Promise<DeckMeta[]>;
  deleteDeck(id: string): Promise<void>;
  // Share = an immutable read-only snapshot addressed by an opaque token.
  createShare(deck: Deck): Promise<string>;
  getShare(token: string): Promise<Deck | null>;
  // Generated images, served from /api/image/[id].
  putImage(id: string, image: StoredImage): Promise<void>;
  getImage(id: string): Promise<StoredImage | null>;
  // Accounts.
  createUser(email: string, passwordHash: string): Promise<User>;
  createGuestUser(): Promise<User>;
  upgradeUser(id: string, email: string, passwordHash: string): Promise<void>;
  getUserByEmail(email: string): Promise<{ id: string; email: string; passwordHash: string; guest: boolean } | null>;
  getUserById(id: string): Promise<User | null>;
  createSession(token: string, userId: string, expiresAt: number): Promise<void>;
  getSession(token: string): Promise<Session | null>;
  deleteSession(token: string): Promise<void>;
}

// Cached singleton (survives HMR via globalThis) so we don't reopen the DB per request.
const g = globalThis as unknown as { __deckStore?: Promise<DeckStore> };

export function getStore(): Promise<DeckStore> {
  if (!g.__deckStore) g.__deckStore = create();
  return g.__deckStore;
}

async function create(): Promise<DeckStore> {
  const url = process.env.DATABASE_URL;
  let store: DeckStore;
  if (url && /^postgres(ql)?:\/\//.test(url)) {
    const { PostgresStore } = await import("./postgres");
    store = new PostgresStore(url);
  } else {
    const { SqliteStore } = await import("./sqlite");
    store = new SqliteStore(process.env.DECKGEN_DB_PATH);
  }
  await store.init();
  return store;
}
