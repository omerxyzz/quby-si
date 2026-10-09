import { Router } from "express";
import { sql } from "../db.js";
import { requireAuth } from "../auth/sessions.js";
import { decryptField } from "../crypto.js";
import { ensureAiCredits } from "../plans.js";

function isoDay(offset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export const notificationsRouter = Router();
notificationsRouter.use(requireAuth);

/** Başlık çanındaki panel için özet: geciken görevler, bugünkü etkinlikler, bekleyen yakalamalar, kredi. */
notificationsRouter.get("/", (req, res) => {
  const userId = req.user!.id;
  const today = isoDay();

  const overdue = sql.all<{ title: string; due_date: string }>(
    "SELECT title, due_date FROM tasks WHERE user_id = ? AND completed = 0 AND due_date IS NOT NULL AND due_date < ? ORDER BY due_date LIMIT 5",
    userId,
    today,
  ).map((t) => ({ title: decryptField(t.title) ?? "", dueDate: t.due_date }));
  const overdueCount =
    sql.get<{ c: number }>(
      "SELECT COUNT(*) AS c FROM tasks WHERE user_id = ? AND completed = 0 AND due_date IS NOT NULL AND due_date < ?",
      userId,
      today,
    )?.c ?? 0;

  const nowHm = new Date().toTimeString().slice(0, 5);
  const todayEvents = sql.all<{ title: string; start_time: string }>(
    "SELECT title, start_time FROM events WHERE user_id = ? AND date = ? AND start_time >= ? ORDER BY start_time LIMIT 5",
    userId,
    today,
    nowHm,
  ).map((e) => ({ title: decryptField(e.title) ?? "", start: e.start_time }));

  const inboxPending =
    sql.get<{ c: number }>(
      "SELECT COUNT(*) AS c FROM inbox_items WHERE user_id = ? AND status = 'duzenlenmedi'",
      userId,
    )?.c ?? 0;

  const user = sql.get<{ id: string; plan: string; plan_expires: number | null; ai_credits: number | null; ai_credits_reset_at: number | null }>(
    "SELECT id, plan, plan_expires, ai_credits, ai_credits_reset_at FROM users WHERE id = ?",
    userId,
  );
  const credits = user ? ensureAiCredits(user) : 0;

  res.json({
    overdue: { count: overdueCount, items: overdue },
    todayEvents,
    inboxPending,
    credits,
  });
});
