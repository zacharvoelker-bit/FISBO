const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const dataDir = path.join(__dirname, '..', 'data');
const uploadsDir = path.join(__dirname, '..', 'uploads', 'photos');
const dbPath = path.join(dataDir, 'listings.db');

function ensureDirs() {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(uploadsDir, { recursive: true });
}

function columnNames(db, table) {
  return db.prepare(`PRAGMA table_info(${table})`).all().map((col) => col.name);
}

function addColumnIfMissing(db, table, column, definition) {
  const cols = columnNames(db, table);
  if (!cols.includes(column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function migrate(db) {
  addColumnIfMissing(db, 'listings', 'published_at', 'TEXT');
  addColumnIfMissing(db, 'listings', 'featured', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing(db, 'listings', 'featured_until', 'TEXT');
  addColumnIfMissing(db, 'listings', 'featured_declined', 'INTEGER NOT NULL DEFAULT 0');
  addColumnIfMissing(db, 'listings', 'checkin_status', "TEXT NOT NULL DEFAULT 'none'");
  addColumnIfMissing(db, 'listings', 'checkin_sent_at', 'TEXT');
  addColumnIfMissing(db, 'listings', 'checkin_followup_sent_at', 'TEXT');

  db.exec(`
    CREATE TABLE IF NOT EXISTS checkin_outbox (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      listing_id INTEGER NOT NULL,
      kind TEXT NOT NULL,
      channel TEXT NOT NULL DEFAULT 'email',
      subject TEXT,
      body TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE
    );
  `);
}

function getDb() {
  ensureDirs();
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS listings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      address TEXT NOT NULL,
      city TEXT NOT NULL,
      zip TEXT,
      price TEXT,
      beds REAL,
      baths REAL,
      sqft INTEGER,
      type TEXT,
      headline TEXT,
      description TEXT,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS listing_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      listing_id INTEGER NOT NULL,
      filename TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE
    );
  `);
  migrate(db);
  return db;
}

module.exports = { getDb, uploadsDir, dataDir };
