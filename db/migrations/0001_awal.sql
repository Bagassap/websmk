-- Struktur database D1 (SQLite). Tanggal disimpan sebagai teks ISO 8601 UTC,
-- contoh 2026-11-04T05:25:09.000Z. Nilai benar/salah disimpan sebagai 1/0.

CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  must_change_password INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE terms (
  id INTEGER PRIMARY KEY,
  taxonomy TEXT NOT NULL CHECK (taxonomy IN ('category', 'tag')),
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  UNIQUE (taxonomy, slug)
);

CREATE TABLE media (
  id INTEGER PRIMARY KEY,
  wp_id INTEGER UNIQUE,
  title TEXT NOT NULL DEFAULT '',
  alt TEXT NOT NULL DEFAULT '',
  path TEXT NOT NULL UNIQUE,
  mime TEXT NOT NULL DEFAULT '',
  in_gallery INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX media_list_idx ON media (created_at DESC, id DESC);

CREATE TABLE contents (
  id INTEGER PRIMARY KEY,
  wp_id INTEGER UNIQUE,
  type TEXT NOT NULL CHECK (type IN ('post', 'page')),
  title TEXT NOT NULL,
  slug TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  content_html TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('publish', 'draft', 'trash')),
  featured_media_id INTEGER REFERENCES media(id) ON DELETE SET NULL,
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  redirect_url TEXT,
  views INTEGER NOT NULL DEFAULT 0,
  published_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (type, slug)
);
CREATE INDEX contents_list_idx ON contents (type, status, published_at DESC);
CREATE INDEX contents_updated_idx ON contents (updated_at DESC);

CREATE TABLE content_terms (
  content_id INTEGER NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
  term_id INTEGER NOT NULL REFERENCES terms(id) ON DELETE CASCADE,
  PRIMARY KEY (content_id, term_id)
);

CREATE TABLE menu_items (
  id INTEGER PRIMARY KEY,
  wp_id INTEGER UNIQUE,
  parent_id INTEGER REFERENCES menu_items(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  url TEXT,
  position INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE staff (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT '',
  photo TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL DEFAULT 0,
  UNIQUE (name, role)
);

CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

-- Sesi login panel admin. Token asli hanya ada di cookie, di sini disimpan hash-nya.
CREATE TABLE admin_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);

-- Pembatas percobaan login per alamat IP.
CREATE TABLE login_attempts (
  ip TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  first_at INTEGER NOT NULL
);
