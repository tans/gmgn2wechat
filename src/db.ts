import { Database } from "bun:sqlite";
import { dirname } from "node:path";
import { mkdirSync } from "node:fs";
import { config } from "./config";

mkdirSync(dirname(config.dbPath), { recursive: true });

export const db = new Database(config.dbPath, { create: true });

db.exec(`
CREATE TABLE IF NOT EXISTS seen_tokens (
  address TEXT PRIMARY KEY,
  symbol TEXT,
  platform TEXT,
  first_seen_at INTEGER NOT NULL,
  pushed_at INTEGER,
  raw_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS push_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  address TEXT NOT NULL,
  channel TEXT NOT NULL,
  status TEXT NOT NULL,
  message TEXT,
  created_at INTEGER NOT NULL
);
`);

export function hasSeen(address: string): boolean {
  const row = db.query("SELECT address FROM seen_tokens WHERE address = ? LIMIT 1").get(address);
  return !!row;
}

export function saveSeen(token: { address: string; symbol?: string; launchpad_platform?: string; platform?: string }, raw: unknown): void {
  db.query(`
    INSERT OR IGNORE INTO seen_tokens(address, symbol, platform, first_seen_at, raw_json)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    token.address,
    token.symbol || null,
    token.launchpad_platform || token.platform || null,
    Math.floor(Date.now() / 1000),
    JSON.stringify(raw),
  );
}

export function markPushed(address: string): void {
  db.query("UPDATE seen_tokens SET pushed_at = ? WHERE address = ?").run(Math.floor(Date.now() / 1000), address);
}

export function logPush(address: string, channel: string, status: string, message?: string): void {
  db.query(`
    INSERT INTO push_logs(address, channel, status, message, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(address, channel, status, message || null, Math.floor(Date.now() / 1000));
}

if (import.meta.main) {
  console.log(`DB initialized: ${config.dbPath}`);
}
