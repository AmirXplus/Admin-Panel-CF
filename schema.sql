-- Admin Panel (Cloudflare D1) schema
-- Run: npx wrangler d1 execute admin-panel-bot-db --remote --file=./schema.sql

CREATE TABLE IF NOT EXISTS users (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  username    TEXT,
  key         TEXT NOT NULL,
  device_id   TEXT,
  expiry_date TEXT,
  created_at  TEXT,
  created_by  INTEGER
);
CREATE INDEX IF NOT EXISTS idx_users_key ON users(key);
CREATE INDEX IF NOT EXISTS idx_users_created_by ON users(created_by);

-- repo_name is intentionally NOT unique: several sellers can share a repository
CREATE TABLE IF NOT EXISTS sellers (
  user_id   INTEGER PRIMARY KEY,
  repo_name TEXT NOT NULL,
  added_by  INTEGER,
  added_at  TEXT
);

CREATE TABLE IF NOT EXISTS resellers (
  user_id     INTEGER PRIMARY KEY,
  expiry_date TEXT,
  max_users   INTEGER,
  added_by    INTEGER,
  added_at    TEXT
);
