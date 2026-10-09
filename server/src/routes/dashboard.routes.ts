import { Router } from "express";
import { sql } from "../db.js";
import { requireAuth } from "../auth/sessions.js";
import { DATE_RE } from "../validate.js";
import { decryptField } from "../crypto.js";

export const dashboardRouter = Router();
dashboardRouter.use(requireAuth);

export function dashboardData(userId: string, date: string) {
  const tasks = sql.all<{
    id: string;
    title: string;
    category: string;
    priority: string;
    due_time: string | null;
    completed: number;
    sub_done: number;
    sub_total: number;
  }>(
    `SELECT t.id, t.title, t.category, t.priority, t.due_time, t.completed,
            (SELECT COUNT(*) FROM subtasks st WHERE st.task_id = t.id AND st.done = 1) AS sub_done,
            (SELECT COUNT(*) FROM subtasks st WHERE st.task_id = t.id) AS sub_total
     FROM tasks t
     WHERE t.user_id = ? AND t.due_date = ?
     ORDER BY t.completed ASC, t.due_time IS NULL, t.due_time ASC`,
    userId,
    date,
  );

  const events = sql.all<{ id: string; title: string; start_time: string; end_time: string; category: string }>(
    "SELECT id, title, start_time, end_time, category FROM events WHERE user_id = ? AND date = ? ORDER BY start_time",
    userId,
    date,
  );

  const focus = sql.get<{ total: number }>(
    "SELECT SUM(minutes) AS total FROM study_sessions WHERE user_id = ? AND date = ?",
    userId,
    date,
  );

  const goal = sql.get<{ daily_goal: number }>("SELECT daily_goal FROM users WHERE id = ?", userId);

  const nextEvents = sql.all<{ id: string; title: string; date: string; start_time: string; end_time: string; category: string }>(
    `SELECT id, title, date, start_time, end_time, category FROM events
     WHERE user_id = ? AND (date > ? OR (date = ? AND start_time > time('now', 'localtime')))
     ORDER BY date, start_time LIMIT 3`,
    userId,
    date,
    date,
  );

  return {
    date,
    tasks: tasks.map((t) => ({
      id: t.id,
      title: decryptField(t.title) ?? "",
      category: t.category,
      priority: t.priority,
      dueTime: t.due_time,
      completed: t.completed === 1,
      subtasks: { done: t.sub_done, total: t.sub_total },
    })),
    events: events.map((e) => ({
      id: e.id,
      title: decryptField(e.title) ?? "",
      date,
      start: e.start_time,
      end: e.end_time,
      category: e.category,
    })),
    focusMinutes: focus?.total ?? 0,
    goal: { done: tasks.filter((t) => t.completed).length, total: goal?.daily_goal ?? 5 },
    nextEvents: nextEvents.map((e) => ({
      id: e.id,
      title: decryptField(e.title) ?? "",
      date: e.date,
      start: e.start_time,
      end: e.end_time,
      category: e.category,
    })),
  };
}

dashboardRouter.get("/", (req, res) => {
  const rawDate = typeof req.query.date === "string" ? req.query.date : "";
  let date = new Date().toISOString().slice(0, 10);
  if (DATE_RE.test(rawDate)) {
    const [y, m, d] = rawDate.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d) {
      date = rawDate;
    }
  }
  res.json(dashboardData(req.user!.id, date));
});
