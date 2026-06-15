import { nanoid } from "nanoid";
import { Pool } from "pg";
import { DeckSchema, type Deck } from "../deck/schema";
import type { DeckMeta, DeckStore, Session, StoredImage, User } from "./store";

// Postgres backend, enabled by setting DATABASE_URL=postgres://… Mirrors the
// SQLite schema. (Not exercised in local dev here, but uses standard SQL.)
export class PostgresStore implements DeckStore {
  private pool: Pool;
  constructor(url: string) {
    this.pool = new Pool({ connectionString: url });
  }

  async init() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS decks (id TEXT PRIMARY KEY, owner_id TEXT, title TEXT, data JSONB, updated_at BIGINT);
      CREATE TABLE IF NOT EXISTS shares (token TEXT PRIMARY KEY, data JSONB, created_at BIGINT);
      CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, mime TEXT, bytes BYTEA, created_at BIGINT);
      CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE, password_hash TEXT, created_at BIGINT, is_guest BOOLEAN DEFAULT FALSE);
      CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT, expires_at BIGINT);
      ALTER TABLE decks ADD COLUMN IF NOT EXISTS owner_id TEXT;
      ALTER TABLE users ADD COLUMN IF NOT EXISTS is_guest BOOLEAN DEFAULT FALSE;
    `);
  }

  async upsertDeck(deck: Deck, ownerId: string) {
    await this.pool.query(
      `INSERT INTO decks (id, owner_id, title, data, updated_at) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, data = EXCLUDED.data, updated_at = EXCLUDED.updated_at`,
      [deck.id, ownerId, deck.title, JSON.stringify(deck), Date.now()],
    );
  }

  async getDeck(id: string) {
    const { rows } = await this.pool.query("SELECT data FROM decks WHERE id = $1", [id]);
    return rows[0] ? parseDeck(rows[0].data) : null;
  }

  async ownerOf(id: string) {
    const { rows } = await this.pool.query("SELECT owner_id FROM decks WHERE id = $1", [id]);
    return rows[0] ? (rows[0].owner_id as string | null) : null;
  }

  async listDecks(ownerId: string): Promise<DeckMeta[]> {
    const { rows } = await this.pool.query(
      "SELECT id, title, updated_at FROM decks WHERE owner_id = $1 ORDER BY updated_at DESC",
      [ownerId],
    );
    return rows.map((r) => ({ id: r.id, title: r.title, updatedAt: Number(r.updated_at) }));
  }

  async deleteDeck(id: string) {
    await this.pool.query("DELETE FROM decks WHERE id = $1", [id]);
  }

  async createShare(deck: Deck) {
    const token = nanoid(12);
    await this.pool.query("INSERT INTO shares (token, data, created_at) VALUES ($1, $2, $3)", [
      token,
      JSON.stringify(deck),
      Date.now(),
    ]);
    return token;
  }

  async getShare(token: string) {
    const { rows } = await this.pool.query("SELECT data FROM shares WHERE token = $1", [token]);
    return rows[0] ? parseDeck(rows[0].data) : null;
  }

  async putImage(id: string, image: StoredImage) {
    await this.pool.query(
      `INSERT INTO images (id, mime, bytes, created_at) VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO UPDATE SET mime = EXCLUDED.mime, bytes = EXCLUDED.bytes`,
      [id, image.mime, Buffer.from(image.bytes), Date.now()],
    );
  }

  async getImage(id: string) {
    const { rows } = await this.pool.query("SELECT mime, bytes FROM images WHERE id = $1", [id]);
    if (!rows[0]) return null;
    return { mime: rows[0].mime as string, bytes: new Uint8Array(rows[0].bytes as Buffer) };
  }

  async createUser(email: string, passwordHash: string): Promise<User> {
    const id = nanoid(12);
    const createdAt = Date.now();
    await this.pool.query("INSERT INTO users (id, email, password_hash, created_at, is_guest) VALUES ($1, $2, $3, $4, FALSE)", [
      id,
      email,
      passwordHash,
      createdAt,
    ]);
    return { id, email, createdAt, guest: false };
  }

  async createGuestUser(): Promise<User> {
    const id = nanoid(12);
    const createdAt = Date.now();
    const email = `guest-${id}@guest.local`;
    await this.pool.query("INSERT INTO users (id, email, password_hash, created_at, is_guest) VALUES ($1, $2, '', $3, TRUE)", [
      id,
      email,
      createdAt,
    ]);
    return { id, email, createdAt, guest: true };
  }

  async upgradeUser(id: string, email: string, passwordHash: string) {
    await this.pool.query("UPDATE users SET email = $1, password_hash = $2, is_guest = FALSE WHERE id = $3", [
      email,
      passwordHash,
      id,
    ]);
  }

  async getUserByEmail(email: string) {
    const { rows } = await this.pool.query("SELECT id, email, password_hash, is_guest FROM users WHERE email = $1", [email]);
    return rows[0]
      ? { id: rows[0].id, email: rows[0].email, passwordHash: rows[0].password_hash, guest: !!rows[0].is_guest }
      : null;
  }

  async getUserById(id: string): Promise<User | null> {
    const { rows } = await this.pool.query("SELECT id, email, created_at, is_guest FROM users WHERE id = $1", [id]);
    return rows[0]
      ? { id: rows[0].id, email: rows[0].email, createdAt: Number(rows[0].created_at), guest: !!rows[0].is_guest }
      : null;
  }

  async createSession(token: string, userId: string, expiresAt: number) {
    await this.pool.query("INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, $3)", [
      token,
      userId,
      expiresAt,
    ]);
  }

  async getSession(token: string): Promise<Session | null> {
    const { rows } = await this.pool.query("SELECT user_id, expires_at FROM sessions WHERE token = $1", [token]);
    return rows[0] ? { userId: rows[0].user_id, expiresAt: Number(rows[0].expires_at) } : null;
  }

  async deleteSession(token: string) {
    await this.pool.query("DELETE FROM sessions WHERE token = $1", [token]);
  }
}

function parseDeck(data: unknown): Deck | null {
  const obj = typeof data === "string" ? safeParse(data) : data;
  const parsed = DeckSchema.safeParse(obj);
  return parsed.success ? parsed.data : null;
}
function safeParse(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}
