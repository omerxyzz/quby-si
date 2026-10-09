import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { config } from "./config.js";

/**
 * SQLite (node:sqlite — yerleşik, harici bağımlılık yok).
 * Tüm sorgular parametreli (? placeholder) çalıştırılır; string birleştirme yasaktır.
 */
export const db = new DatabaseSync(path.join(config.dataDir, "quby.db"));

db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  email_hmac TEXT UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT,
  google_id TEXT UNIQUE,
  email_verified INTEGER NOT NULL DEFAULT 0,
  prefs TEXT NOT NULL DEFAULT '{}',
  daily_goal INTEGER NOT NULL DEFAULT 5,
  role TEXT NOT NULL DEFAULT 'user',
  plan TEXT NOT NULL DEFAULT 'free',
  plan_expires INTEGER,
  last_login_at INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS email_tokens (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  notes TEXT,
  category TEXT NOT NULL DEFAULT 'kisisel',
  priority TEXT NOT NULL DEFAULT 'orta',
  due_date TEXT,
  due_time TEXT,
  completed INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_tasks_user ON tasks(user_id, due_date);

CREATE TABLE IF NOT EXISTS subtasks (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0,
  position INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'kisisel',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_events_user ON events(user_id, date);

CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  category TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS inbox_items (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'yazili',
  status TEXT NOT NULL DEFAULT 'duzenlenmedi',
  attachment_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS attachments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stored_name TEXT NOT NULL,
  original_name TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS habits (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'check',
  color TEXT NOT NULL DEFAULT 'brand',
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS habit_days (
  habit_id TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  PRIMARY KEY (habit_id, date)
);

CREATE TABLE IF NOT EXISTS subjects (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  weekly_goal_min INTEGER NOT NULL DEFAULT 120,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS study_blocks (
  id TEXT PRIMARY KEY,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  weekday INTEGER NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS study_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  minutes INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS exams (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  exam_date TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS system_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  level TEXT NOT NULL DEFAULT 'info',
  category TEXT NOT NULL,
  message TEXT NOT NULL,
  user_id TEXT,
  ip TEXT,
  meta TEXT
);
CREATE INDEX IF NOT EXISTS idx_logs_ts ON system_logs(ts DESC);

CREATE TABLE IF NOT EXISTS study_cards (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  source_kind TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_cards_user ON study_cards(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS study_cards_items (
  id TEXT PRIMARY KEY,
  card_id TEXT NOT NULL,
  front TEXT NOT NULL,
  back TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_cards_items_card ON study_cards_items(card_id, position);

CREATE TABLE IF NOT EXISTS analytics_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  vid TEXT NOT NULL,
  sid TEXT NOT NULL,
  uid TEXT,
  type TEXT NOT NULL,
  path TEXT,
  referrer TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  lang TEXT,
  device TEXT,
  browser TEXT,
  os TEXT,
  screen_w INTEGER,
  duration_ms INTEGER,
  meta TEXT
);
CREATE INDEX IF NOT EXISTS idx_ae_ts ON analytics_events(ts);
CREATE INDEX IF NOT EXISTS idx_ae_type_ts ON analytics_events(type, ts);
CREATE INDEX IF NOT EXISTS idx_ae_sid ON analytics_events(sid);
`);

// Eski şemadan güncelleme (şifreli sürüme geçiş): eksik kolonları ekle.
for (const alter of [
  "ALTER TABLE users ADD COLUMN email_hmac TEXT",
  "ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'",
  "ALTER TABLE users ADD COLUMN plan TEXT NOT NULL DEFAULT 'free'",
  "ALTER TABLE users ADD COLUMN plan_expires INTEGER",
  "ALTER TABLE users ADD COLUMN last_login_at INTEGER",
  "ALTER TABLE users ADD COLUMN ai_credits INTEGER",
  "ALTER TABLE users ADD COLUMN ai_credits_reset_at INTEGER",
  "ALTER TABLE users ADD COLUMN voice_plans_date TEXT",
  "ALTER TABLE users ADD COLUMN voice_plans_used INTEGER NOT NULL DEFAULT 0",
  "ALTER TABLE users ADD COLUMN cards_date TEXT",
  "ALTER TABLE users ADD COLUMN cards_used INTEGER NOT NULL DEFAULT 0",
]) {
  try {
    db.exec(alter);
  } catch {
    // kolon zaten var
  }
}
try {
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_hmac ON users(email_hmac)");
} catch {
  // yinelenen değer varsa indeks sonraya bırakılır
}

type SqlParam = string | number | null;

export const sql = {
  get<T>(query: string, ...params: SqlParam[]): T | undefined {
    return db.prepare(query).get(...params) as T | undefined;
  },
  all<T>(query: string, ...params: SqlParam[]): T[] {
    return db.prepare(query).all(...params) as T[];
  },
  run(query: string, ...params: SqlParam[]): { changes: number } {
    const result = db.prepare(query).run(...params);
    return { changes: Number(result.changes) };
  },
};
