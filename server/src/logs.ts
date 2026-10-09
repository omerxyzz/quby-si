import { sql } from "./db.js";

/** KVKK güvenlik istisnası kapsamında olay günlüğü — kişisel içerik yazılmaz, yalnızca olay türü/kimlik. */
export function logEvent(
  category: string,
  message: string,
  opts: {
    userId?: string | null;
    ip?: string | null;
    level?: "info" | "warn" | "alert";
    meta?: Record<string, unknown>;
  } = {},
) {
  try {
    sql.run(
      "INSERT INTO system_logs (ts, level, category, message, user_id, ip, meta) VALUES (?, ?, ?, ?, ?, ?, ?)",
      Date.now(),
      opts.level ?? "info",
      category,
      message,
      opts.userId ?? null,
      opts.ip ?? null,
      opts.meta ? JSON.stringify(opts.meta) : null,
    );
  } catch (err) {
    console.error("[log] yazılamadı:", err instanceof Error ? err.message : err);
  }
}
