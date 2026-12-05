import "server-only";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import type { Database } from "./types";
import { seed } from "./seed";

// Single-process JSON store for the prototype. Swap this module for PostgreSQL later.
export const DATA_DIR = path.join(process.cwd(), "data");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const FILE = path.join(DATA_DIR, "db.json");

export const newId = () => randomUUID();

function save(db: Database) {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(`${FILE}.tmp`, JSON.stringify(db, null, 2));
  renameSync(`${FILE}.tmp`, FILE);
}

export function readDb(): Database {
  if (!existsSync(FILE)) save(seed());
  return JSON.parse(readFileSync(FILE, "utf8")) as Database;
}

/** Synchronous read-modify-write. If fn throws, nothing is saved. */
export function mutate<T>(fn: (db: Database) => T): T {
  const db = readDb();
  const result = fn(db);
  save(db);
  return result;
}

export function notify(db: Database, userId: string, text: string, href: string) {
  db.notifications.unshift({ id: newId(), userId, text, href, read: false, at: new Date().toISOString() });
}
