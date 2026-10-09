import fs from "node:fs";
import path from "node:path";
import { Router, type Request, type Response, type NextFunction } from "express";
import { sql } from "../db.js";
import { config } from "../config.js";
import { decryptField } from "../crypto.js";
import { logEvent } from "../logs.js";
import { effectivePlan, PLAN_LABELS } from "../plans.js";
import { z } from "zod";
import { validate } from "../validate.js";

export const adminRouter = Router();

adminRouter.use((req: Request, res: Response, next: NextFunction) => {
  if (req.user?.role !== "admin") {
    res.status(403).json({ error: "Yönetici yetkisi gerekir." });
    return;
  }
  next();
});

interface AdminUserRow {
  id: string;
  email: string;
  name: string;
  email_verified: number;
  google_id: string | null;
  password_hash: string | null;
  role: string;
  plan: string;
  plan_expires: number | null;
  created_at: string;
  last_login_at: number | null;
  tasks: number;
  notes: number;
  events: number;
}

function shapeUser(row: AdminUserRow) {
  const plan = effectivePlan(row);
  return {
    id: row.id,
    email: decryptField(row.email) ?? "(çözülemedi)",
    name: decryptField(row.name) ?? "",
    emailVerified: row.email_verified === 1,
    hasGoogle: Boolean(row.google_id),
    hasPassword: Boolean(row.password_hash),
    role: row.role,
    plan,
    planLabel: PLAN_LABELS[plan],
    planExpires: row.plan_expires,
    createdAt: row.created_at,
    lastLoginAt: row.last_login_at,
    counts: { tasks: row.tasks, notes: row.notes, events: row.events },
  };
}

const USER_QUERY = `
  SELECT u.*, 
    (SELECT COUNT(*) FROM tasks WHERE user_id = u.id) AS tasks,
    (SELECT COUNT(*) FROM notes WHERE user_id = u.id) AS notes,
    (SELECT COUNT(*) FROM events WHERE user_id = u.id) AS events
  FROM users u`;

/** Genel bakış istatistikleri. */
adminRouter.get("/overview", (req, res) => {
  const users = sql.get<{ c: number }>("SELECT COUNT(*) AS c FROM users")!;
  const verified = sql.get<{ c: number }>("SELECT COUNT(*) AS c FROM users WHERE email_verified = 1")!;
  const google = sql.get<{ c: number }>("SELECT COUNT(*) AS c FROM users WHERE google_id IS NOT NULL")!;
  const tasks = sql.get<{ c: number }>("SELECT COUNT(*) AS c FROM tasks")!;
  const notes = sql.get<{ c: number }>("SELECT COUNT(*) AS c FROM notes")!;
  const events = sql.get<{ c: number }>("SELECT COUNT(*) AS c FROM events")!;
  const uploads = sql.get<{ c: number }>("SELECT COUNT(*) AS c FROM attachments")!;
  const logs = sql.get<{ c: number }>("SELECT COUNT(*) AS c FROM system_logs WHERE ts > ?", Date.now() - 7 * 86400000)!;
  const planRows = sql.all<{ plan: string; c: number }>(
    "SELECT plan, COUNT(*) AS c FROM users GROUP BY plan",
  );
  const plans: Record<string, number> = { free: 0, pro: 0, max: 0 };
  for (const row of planRows) plans[row.plan] ??= 0, plans[row.plan] = row.c;

  const since = Date.now() - 13 * 86400000;
  const signupRows = sql.all<{ day: string; c: number }>(
    `SELECT date(created_at) AS day, COUNT(*) AS c FROM users WHERE created_at >= date('now', '-13 days') GROUP BY day`,
  );
  const byDay: Record<string, number> = {};
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    byDay[d] = 0;
  }
  for (const row of signupRows) byDay[row.day] = row.c;

  logEvent("admin", "Yonetici genel bakim goruntulendi", {
    userId: req.user?.id,
    ip: req.ip,
  });
  res.json({
    users: users.c,
    verified: verified.c,
    google: google.c,
    tasks: tasks.c,
    notes: notes.c,
    events: events.c,
    uploads: uploads.c,
    logs7d: logs.c,
    plans,
    signupsByDay: byDay,
  });
});

/** Üye listesi (arama: e-posta HMAC üzerinden — içerik çözülmeden eşleşir). */
adminRouter.get("/users", (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  let rows: AdminUserRow[];
  if (search) {
    // HMAC indeksi yalnızca tam e-posta eşleşmesi verir; kısmi arama için tümünü çözüp JS tarafında filtrele.
    const all = sql.all<AdminUserRow>(`${USER_QUERY} ORDER BY u.created_at DESC LIMIT 500`);
    const q = search.toLocaleLowerCase("tr");
    rows = all.filter(
      (row) =>
        (decryptField(row.email) ?? "").toLocaleLowerCase("tr").includes(q) ||
        (decryptField(row.name) ?? "").toLocaleLowerCase("tr").includes(q),
    );
  } else {
    rows = sql.all<AdminUserRow>(`${USER_QUERY} ORDER BY u.created_at DESC LIMIT 500`);
  }
  logEvent("admin", "Uye listesi goruntulendi", { userId: req.user!.id, ip: req.ip, meta: { count: rows.length } });
  res.json({ users: rows.map(shapeUser) });
});

adminRouter.patch(
  "/users/:id/plan",
  validate(z.object({ plan: z.enum(["free", "pro", "max"]) })),
  (req, res) => {
    const { plan } = res.locals.data;
    const target = sql.get<{ id: string }>(
      "SELECT id FROM users WHERE id = ?",
      req.params.id,
    );
    if (!target) {
      res.status(404).json({ error: "Kullanıcı bulunamadı." });
      return;
    }
    sql.run(
      "UPDATE users SET plan = ?, plan_expires = NULL, updated_at = datetime('now') WHERE id = ?",
      plan,
      req.params.id,
    );
    logEvent("admin", "Uye plani degistirildi", {
      userId: req.user!.id,
      ip: req.ip,
      level: "alert",
      meta: { target: req.params.id, plan },
    });
    res.json({ ok: true });
  },
);

adminRouter.delete("/users/:id", (req, res) => {
  if (req.params.id === req.user!.id) {
    res.status(400).json({ error: "Kendi hesabını yönetim panelinden silemezsin." });
    return;
  }
  const target = sql.get<{ id: string }>("SELECT id FROM users WHERE id = ?", req.params.id);
  if (!target) {
    res.status(404).json({ error: "Kullanıcı bulunamadı." });
    return;
  }
  // KVKK: tam silme — kullanıcı verileri kaskadla gider, dosyalar ve klasör de silinir.
  sql.run("DELETE FROM users WHERE id = ?", req.params.id);
  const userDir = path.join(config.uploadsDir, req.params.id);
  fs.rmSync(userDir, { recursive: true, force: true });
  logEvent("admin", "Uye hesabi ve verileri silindi (KVKK)", {
    userId: req.user!.id,
    ip: req.ip,
    level: "alert",
    meta: { target: req.params.id },
  });
  res.json({ ok: true });
});

adminRouter.get("/logs", (req, res) => {
  const category = typeof req.query.category === "string" ? req.query.category : "";
  const level = typeof req.query.level === "string" ? req.query.level : "";
  const limit = Math.min(200, Number(req.query.limit) || 100);
  let rows = sql.all<{
    id: number;
    ts: number;
    level: string;
    category: string;
    message: string;
    user_id: string | null;
    ip: string | null;
    meta: string | null;
  }>("SELECT * FROM system_logs ORDER BY ts DESC LIMIT ?", limit * 3);
  if (category) rows = rows.filter((r) => r.category === category);
  if (level) rows = rows.filter((r) => r.level === level);
  res.json({ logs: rows.slice(0, limit) });
});

/* ---------------- Analitik (ziyaretçi istatistikleri) ---------------- */

adminRouter.get("/analytics", (req, res) => {
  const days = Math.min(90, Math.max(1, Number(req.query.days) || 30));
  const since = Date.now() - days * 24 * 60 * 60 * 1000;
  const now = Date.now();

  const totals = sql.get<{ visitors: number; sessions: number; pageviews: number }>(
    `SELECT COUNT(DISTINCT vid) AS visitors, COUNT(DISTINCT sid) AS sessions,
            SUM(CASE WHEN type = 'pageview' THEN 1 ELSE 0 END) AS pageviews
     FROM analytics_events WHERE ts >= ?`,
    since,
  )!;
  const registered = sql.get<{ c: number }>(
    "SELECT COUNT(DISTINCT sid) AS c FROM analytics_events WHERE ts >= ? AND uid IS NOT NULL",
    since,
  )!.c;
  const live = sql.get<{ c: number }>(
    "SELECT COUNT(DISTINCT sid) AS c FROM analytics_events WHERE ts >= ?",
    now - 5 * 60_000,
  )!.c;
  const dur = sql.get<{ avg: number | null }>(
    `SELECT AVG(s) AS avg FROM (SELECT SUM(duration_ms) AS s FROM analytics_events WHERE ts >= ? AND duration_ms IS NOT NULL GROUP BY sid)`,
    since,
  );

  const daily = sql.all<{ day: string; visitors: number; sessions: number; pageviews: number }>(
    `SELECT date(ts / 1000, 'unixepoch', 'localtime') AS day,
            COUNT(DISTINCT vid) AS visitors, COUNT(DISTINCT sid) AS sessions,
            SUM(CASE WHEN type = 'pageview' THEN 1 ELSE 0 END) AS pageviews
     FROM analytics_events WHERE ts >= ? GROUP BY day ORDER BY day`,
    since,
  );
  const pages = sql.all<{ path: string; views: number; avg_ms: number | null }>(
    `SELECT path, SUM(CASE WHEN type = 'pageview' THEN 1 ELSE 0 END) AS views, AVG(duration_ms) AS avg_ms
     FROM analytics_events WHERE ts >= ? AND path IS NOT NULL AND type IN ('pageview','ping')
     GROUP BY path ORDER BY views DESC LIMIT 10`,
    since,
  );
  const referrers = sql.all<{ referrer: string; c: number }>(
    `SELECT COALESCE(referrer, '(doğrudan)') AS referrer, COUNT(DISTINCT sid) AS c
     FROM analytics_events WHERE ts >= ? GROUP BY referrer ORDER BY c DESC LIMIT 8`,
    since,
  );
  const langs = sql.all<{ lang: string; c: number }>(
    `SELECT COALESCE(lang, '-') AS lang, COUNT(DISTINCT sid) AS c FROM analytics_events
     WHERE ts >= ? GROUP BY lang ORDER BY c DESC LIMIT 5`,
    since,
  );
  const devices = sql.all<{ device: string; c: number }>(
    `SELECT COALESCE(device, '-') AS device, COUNT(DISTINCT sid) AS c FROM analytics_events
     WHERE ts >= ? GROUP BY device ORDER BY c DESC`,
    since,
  );
  const browsers = sql.all<{ browser: string; c: number }>(
    `SELECT COALESCE(browser, '-') AS browser, COUNT(DISTINCT sid) AS c FROM analytics_events
     WHERE ts >= ? GROUP BY browser ORDER BY c DESC LIMIT 5`,
    since,
  );
  const utm = sql.all<{ source: string; medium: string; c: number }>(
    `SELECT COALESCE(utm_source,'-') AS source, COALESCE(utm_medium,'-') AS medium, COUNT(DISTINCT sid) AS c
     FROM analytics_events WHERE ts >= ? AND utm_source IS NOT NULL
     GROUP BY source, medium ORDER BY c DESC LIMIT 5`,
    since,
  );
  const funnel: Record<string, number> = {};
  for (const t of ["register_start", "register_success", "login_success", "pricing_view", "voice_open", "chat_open", "cards_generate", "photo_note"]) {
    funnel[t] = sql.get<{ c: number }>("SELECT COUNT(*) AS c FROM analytics_events WHERE ts >= ? AND type = ?", since, t)!.c;
  }
  const recent = sql.all<{ sid: string; start: number; pages: number; duration_ms: number; device: string; lang: string; referrer: string; registered: number }>(
    `SELECT sid, MIN(ts) AS start,
            SUM(CASE WHEN type = 'pageview' THEN 1 ELSE 0 END) AS pages,
            SUM(COALESCE(duration_ms, 0)) AS duration_ms,
            COALESCE(MAX(device), '-') AS device, COALESCE(MAX(lang), '-') AS lang,
            COALESCE(MAX(referrer), '(doğrudan)') AS referrer,
            MAX(CASE WHEN uid IS NOT NULL THEN 1 ELSE 0 END) AS registered
     FROM analytics_events WHERE ts >= ? GROUP BY sid ORDER BY start DESC LIMIT 15`,
    now - 3 * 24 * 60 * 60 * 1000,
  );

  res.json({
    days,
    totals: {
      visitors: totals?.visitors ?? 0,
      sessions: totals?.sessions ?? 0,
      pageviews: totals?.pageviews ?? 0,
      avgDurationSec: dur?.avg ? Math.round(dur.avg / 1000) : 0,
      registeredSessions: registered,
      live,
    },
    daily, pages, referrers, langs, devices, browsers, utm, funnel, recent,
  });
});
