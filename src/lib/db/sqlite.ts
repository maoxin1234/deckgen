import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { nanoid } from "nanoid";
import { DeckSchema, type Deck } from "../deck/schema";
import type { DeckMeta, DeckStore, Session, StoredImage, User } from "./store";

// Default backend: Node's built-in SQLite. Zero config, file-based, no native deps.
export class SqliteStore implements DeckStore {
  private db!: DatabaseSync;
  private path: string;
  constructor(path?: string) {
    this.path = path || join(process.cwd(), "data", "deckgen.db");
  }

  async init() {
    mkdirSync(dirname(this.path), { recursive: true });
    this.db = new DatabaseSync(this.path);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS decks (id TEXT PRIMARY KEY, owner_id TEXT, title TEXT, data TEXT, updated_at INTEGER);
      CREATE TABLE IF NOT EXISTS shares (token TEXT PRIMARY KEY, data TEXT, created_at INTEGER);
      CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, mime TEXT, bytes BLOB, created_at INTEGER);
      CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE, password_hash TEXT, created_at INTEGER, is_guest INTEGER DEFAULT 0);
      CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT, expires_at INTEGER);
    `);
    // Migrate older DBs that lack newer columns.
    for (const sql of ["ALTER TABLE decks ADD COLUMN owner_id TEXT", "ALTER TABLE users ADD COLUMN is_guest INTEGER DEFAULT 0"]) {
      try {
        this.db.exec(sql);
      } catch {
        /* column already exists */
      }
    }
  }

  async upsertDeck(deck: Deck, ownerId: string) {
    this.db
      .prepare(
        `INSERT INTO decks (id, owner_id, title, data, updated_at) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET title=excluded.title, data=excluded.data, updated_at=excluded.updated_at`,
      )
      .run(deck.id, ownerId, deck.title, JSON.stringify(deck), Date.now());
  }

  async getDeck(id: string) {
    const row = this.db.prepare("SELECT data FROM decks WHERE id = ?").get(id);
    return row ? parseDeck(row.data as string) : null;
  }

  async ownerOf(id: string) {
    const row = this.db.prepare("SELECT owner_id FROM decks WHERE id = ?").get(id);
    return row ? ((row.owner_id as string) ?? null) : null;
  }

  async listDecks(ownerId: string): Promise<DeckMeta[]> {
    const rows = this.db
      .prepare("SELECT id, title, updated_at FROM decks WHERE owner_id = ? ORDER BY updated_at DESC")
      .all(ownerId);
    return rows.map((r) => ({ id: r.id as string, title: r.title as string, updatedAt: r.updated_at as number }));
  }

  async deleteDeck(id: string) {
    this.db.prepare("DELETE FROM decks WHERE id = ?").run(id);
  }

  async createShare(deck: Deck) {
    const token = nanoid(12);
    this.db
      .prepare("INSERT INTO shares (token, data, created_at) VALUES (?, ?, ?)")
      .run(token, JSON.stringify(deck), Date.now());
    return token;
  }

  async getShare(token: string) {
    const row = this.db.prepare("SELECT data FROM shares WHERE token = ?").get(token);
    return row ? parseDeck(row.data as string) : null;
  }

  async putImage(id: string, image: StoredImage) {
    this.db
      .prepare("INSERT OR REPLACE INTO images (id, mime, bytes, created_at) VALUES (?, ?, ?, ?)")
      .run(id, image.mime, image.bytes, Date.now());
  }

  async getImage(id: string) {
    const row = this.db.prepare("SELECT mime, bytes FROM images WHERE id = ?").get(id);
    if (!row) return null;
    return { mime: row.mime as string, bytes: row.bytes as Uint8Array };
  }

  async createUser(email: string, passwordHash: string): Promise<User> {
    const id = nanoid(12);
    const createdAt = Date.now();
    this.db
      .prepare("INSERT INTO users (id, email, password_hash, created_at, is_guest) VALUES (?, ?, ?, ?, 0)")
      .run(id, email, passwordHash, createdAt);
    return { id, email, createdAt, guest: false };
  }

  async createGuestUser(): Promise<User> {
    const id = nanoid(12);
    const createdAt = Date.now();
    const email = `guest-${id}@guest.local`;
    this.db
      .prepare("INSERT INTO users (id, email, password_hash, created_at, is_guest) VALUES (?, ?, '', ?, 1)")
      .run(id, email, createdAt);
    return { id, email, createdAt, guest: true };
  }

  async upgradeUser(id: string, email: string, passwordHash: string) {
    this.db
      .prepare("UPDATE users SET email = ?, password_hash = ?, is_guest = 0 WHERE id = ?")
      .run(email, passwordHash, id);
  }

  async getUserByEmail(email: string) {
    const row = this.db.prepare("SELECT id, email, password_hash, is_guest FROM users WHERE email = ?").get(email);
    return row
      ? { id: row.id as string, email: row.email as string, passwordHash: row.password_hash as string, guest: !!row.is_guest }
      : null;
  }

  async getUserById(id: string): Promise<User | null> {
    const row = this.db.prepare("SELECT id, email, created_at, is_guest FROM users WHERE id = ?").get(id);
    return row
      ? { id: row.id as string, email: row.email as string, createdAt: row.created_at as number, guest: !!row.is_guest }
      : null;
  }

  async createSession(token: string, userId: string, expiresAt: number) {
    this.db.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)").run(token, userId, expiresAt);
  }

  async getSession(token: string): Promise<Session | null> {
    const row = this.db.prepare("SELECT user_id, expires_at FROM sessions WHERE token = ?").get(token);
    return row ? { userId: row.user_id as string, expiresAt: row.expires_at as number } : null;
  }

  async deleteSession(token: string) {
    this.db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
  }
}

function parseDeck(json: string): Deck | null {
  try {
    const parsed = DeckSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
