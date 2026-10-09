import { Router } from "express";
import { sql } from "../db.js";

export const analyticsRouter = Router();

const ALLOWED_TYPES = new Set([
  "pageview", "session_start", "ping", "duration",
  "register_start", "register_success", "login_success",
  "pricing_view", "cta_click", "voice_open", "chat_open",
  "cards_generate", "photo_note", "logout",
]);

/** Basit UA ayrıştırma — ham UA saklanmaz, yalnızca türetilmiş alanlar yazılır. */
function parseUA(ua: string): { device: string; browser: string; os: string } {
  const s = ua || "";
  const device = /iPad|Tablet/i.test(s) ? "tablet" : /Mobi|Android|iPhone/i.test(s) ? "mobile" : "desktop";
  let browser = "other";
  if (/Edg\//.test(s)) browser = "edge";
  else if (/OPR\//.test(s)) browser = "opera";
  else if (/Chrome\//.test(s)) browser = "chrome";
  else if (/Firefox\//.test(s)) browser = "firefox";
  else if (/Safari\//.test(s)) browser = "safari";
  let os = "other";
  if (/Windows/.test(s)) os = "windows";
  else if (/Android/.test(s)) os = "android";
  else if (/iPhone|iPad|iPod/.test(s)) os = "ios";
  else if (/Mac OS X/.test(s)) os = "macos";
  else if (/Linux/.test(s)) os = "linux";
  return { device, browser, os };
}

function clean(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim().slice(0, max);
  return v || null;
}

const INSERT_SQL =
  "INSERT INTO analytics_events (ts, vid, sid, uid, type, path, referrer, utm_source, utm_medium, utm_campaign, lang, device, browser, os, screen_w, duration_ms, meta) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)";

/**
 * Birinci parti ziyaretçi analitiği toplayıcısı.
 * Gövde: { vid, sid, uid?, ua?, events: [{ t, ts?, p?, r?, us?, um?, uc?, l?, w?, d?, m? }] }
 */
analyticsRouter.post("/track", (req, res) => {
  const body = req.body as Record<string, unknown> | undefined;
  const vid = clean(body?.vid, 64);
  const sid = clean(body?.sid, 64);
  const events = Array.isArray(body?.events) ? (body!.events as unknown[]).slice(0, 20) : [];
  if (!vid || !sid || events.length === 0) {
    res.status(400).json({ error: "Geçersiz izleme yükü." });
    return;
  }
  const uid = clean(body?.uid, 64);
  const ua = parseUA(typeof body?.ua === "string" ? body.ua : "");

  for (const raw of events) {
    if (!raw || typeof raw !== "object") continue;
    const e = raw as Record<string, unknown>;
    const type = clean(e.t, 32);
    if (!type || !ALLOWED_TYPES.has(type)) continue;
    const ts = typeof e.ts === "number" ? Math.min(Date.now(), Math.max(Date.now() - 5 * 60_000, e.ts)) : Date.now();
    sql.run(
      INSERT_SQL,
      ts, vid, sid, uid, type,
      clean(e.p, 160), clean(e.r, 120),
      clean(e.us, 60), clean(e.um, 60), clean(e.uc, 80),
      clean(e.l, 4), ua.device, ua.browser, ua.os,
      typeof e.w === "number" ? Math.min(10000, Math.max(0, Math.round(e.w))) : null,
      typeof e.d === "number" ? Math.min(6 * 60 * 60_000, Math.max(0, Math.round(e.d))) : null,
      clean(e.m, 160),
    );
  }
  // Şansla eski kayıt temizliği (180 günden eskiler).
  if (Math.random() < 0.02) {
    sql.run("DELETE FROM analytics_events WHERE ts < ?", Date.now() - 180 * 24 * 60 * 60 * 1000);
  }
  res.json({ ok: true });
});
