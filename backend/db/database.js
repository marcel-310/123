/**
 * database.js – Datenbankinitialisierung mit better-sqlite3
 * Erstellt alle Tabellen falls noch nicht vorhanden und legt einen
 * Standard-Admin-Benutzer an.
 */
const Database = require('better-sqlite3');
const bcrypt   = require('bcryptjs');
const path     = require('path');
const fs       = require('fs');

const DB_PATH = process.env.DB_PATH || './data/getraenke.db';

// Verzeichnis für die Datenbankdatei anlegen, falls nicht vorhanden
const dbDir = path.dirname(path.resolve(DB_PATH));
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');   // bessere Nebenläufigkeit
    db.pragma('foreign_keys = ON');    // Fremdschlüssel aktivieren
  }
  return db;
}

function initDatabase() {
  const db = getDb();

  // ── Tabellen anlegen ──────────────────────────────────────────────────────

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      name          TEXT    NOT NULL,
      email         TEXT    NOT NULL UNIQUE,
      password_hash TEXT    NOT NULL,
      role          TEXT    NOT NULL DEFAULT 'user'  -- 'user' oder 'admin'
    );

    CREATE TABLE IF NOT EXISTS drinks (
      id       INTEGER PRIMARY KEY AUTOINCREMENT,
      name     TEXT    NOT NULL,
      category TEXT,                  -- z.B. Softdrink, Bier, Wasser
      unit     TEXT    NOT NULL DEFAULT 'Flasche',
      active   INTEGER NOT NULL DEFAULT 1  -- 1 = aktiv, 0 = inaktiv
    );

    CREATE TABLE IF NOT EXISTS stocks (
      id       INTEGER PRIMARY KEY AUTOINCREMENT,
      drink_id INTEGER NOT NULL REFERENCES drinks(id),
      location TEXT    NOT NULL,      -- 'lager' oder 'kuehlschrank'
      quantity INTEGER NOT NULL DEFAULT 0,
      UNIQUE(drink_id, location)
    );

    CREATE TABLE IF NOT EXISTS purchases (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      drink_id   INTEGER NOT NULL REFERENCES drinks(id),
      quantity   INTEGER NOT NULL,
      total_cost REAL    NOT NULL,
      unit_cost  REAL    NOT NULL,    -- total_cost / quantity
      date       TEXT    NOT NULL DEFAULT (date('now')),
      comment    TEXT
    );

    CREATE TABLE IF NOT EXISTS movements (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      drink_id      INTEGER NOT NULL REFERENCES drinks(id),
      from_location TEXT    NOT NULL,
      to_location   TEXT    NOT NULL,
      quantity      INTEGER NOT NULL,
      date          TEXT    NOT NULL DEFAULT (datetime('now')),
      user_id       INTEGER NOT NULL REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS consumptions (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      drink_id       INTEGER NOT NULL REFERENCES drinks(id),
      user_id        INTEGER NOT NULL REFERENCES users(id),
      location       TEXT    NOT NULL DEFAULT 'kuehlschrank',
      quantity       INTEGER NOT NULL DEFAULT 1,
      date           TEXT    NOT NULL DEFAULT (datetime('now')),
      price_per_unit REAL                -- optionaler Einstandspreis zum Zeitpunkt der Entnahme
    );
  `);

  // ── Standard-Admin anlegen (nur wenn noch kein User existiert) ────────────
  const count = db.prepare('SELECT COUNT(*) as c FROM users').get();
  if (count.c === 0) {
    const hash = bcrypt.hashSync('admin123', 10);
    db.prepare(`
      INSERT INTO users (name, email, password_hash, role)
      VALUES (?, ?, ?, 'admin')
    `).run('Administrator', 'admin@example.com', hash);
    console.log('  Datenbank initialisiert. Standard-Admin angelegt.');
  }

  console.log(`  Datenbank: ${path.resolve(DB_PATH)}`);
}

module.exports = { getDb, initDatabase };
