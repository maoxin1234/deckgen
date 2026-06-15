// Minimal ambient types for Node's built-in SQLite (node:sqlite), which @types/node
// v20 doesn't ship. Covers only what the SQLite adapter uses.
declare module "node:sqlite" {
  interface Statement {
    run(...params: unknown[]): { changes: number; lastInsertRowid: number | bigint };
    get(...params: unknown[]): Record<string, unknown> | undefined;
    all(...params: unknown[]): Record<string, unknown>[];
  }
  export class DatabaseSync {
    constructor(path: string, options?: unknown);
    exec(sql: string): void;
    prepare(sql: string): Statement;
    close(): void;
  }
}
