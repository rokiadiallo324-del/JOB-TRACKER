// src/models/db.js
// Initializes the SQLite database and creates tables if they don't exist.
// Using better-sqlite3 for a synchronous, zero-config embedded database.

const Database = require("better-sqlite3");
const path = require("path");
require("dotenv").config();

const DB_PATH = process.env.DB_PATH || "./job_tracker.db";
const db = new Database(path.resolve(DB_PATH));

// Enable WAL mode for better performance
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Schema
// -----------------------------------------------------------
// Table: jobs — main entity
// Table: categories — one-to-many relationship (1 category → many jobs)
// -----------------------------------------------------------

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    email         TEXT    NOT NULL UNIQUE,
    password_hash TEXT    NOT NULL,
    created_at    TEXT   NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS categories (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id   INTEGER REFERENCES users(id) ON DELETE CASCADE,
    name      TEXT    NOT NULL,
    color     TEXT    NOT NULL DEFAULT '#6366f1',
    created_at TEXT   NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, name)
  );

  CREATE TABLE IF NOT EXISTS jobs (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id      INTEGER REFERENCES users(id) ON DELETE CASCADE,
    company      TEXT    NOT NULL,
    position     TEXT    NOT NULL,
    location     TEXT,
    status       TEXT    NOT NULL DEFAULT 'applied'
                         CHECK(status IN ('applied','interview','offer','rejected','withdrawn')),
    salary_min   INTEGER,
    salary_max   INTEGER,
    url          TEXT,
    notes        TEXT,
    category_id  INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    applied_at   TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at   TEXT    NOT NULL DEFAULT (datetime('now'))
  );
`);

const columnsFor = (table) => db.prepare(`PRAGMA table_info(${table})`).all().map((col) => col.name);
const categoryColumns = columnsFor("categories");
if (!categoryColumns.includes("user_id")) {
  db.prepare("ALTER TABLE categories ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE").run();
}

const categorySchema = db
  .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'categories'")
  .get()?.sql || "";
if (/name\s+TEXT\s+NOT\s+NULL\s+UNIQUE/i.test(categorySchema)) {
  db.exec(`
    PRAGMA foreign_keys = OFF;
    CREATE TABLE categories_new (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER REFERENCES users(id) ON DELETE CASCADE,
      name       TEXT NOT NULL,
      color      TEXT NOT NULL DEFAULT '#6366f1',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, name)
    );
    INSERT INTO categories_new (id, user_id, name, color, created_at)
      SELECT id, user_id, name, color, created_at FROM categories;
    DROP TABLE categories;
    ALTER TABLE categories_new RENAME TO categories;
    PRAGMA foreign_keys = ON;
  `);
}

const jobColumns = columnsFor("jobs");
if (!jobColumns.includes("user_id")) {
  db.prepare("ALTER TABLE jobs ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE").run();
}

module.exports = db;
