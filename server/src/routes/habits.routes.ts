import { Router } from "express";
import { sql } from "../db.js";
import { requireAuth } from "../auth/sessions.js";
import { decryptField, encryptField } from "../crypto.js";
import { enforceLimit } from "../plans.js";
import { schemas, validate } from "../validate.js";

export const habitsRouter = Router();
habitsRouter.use(requireAuth);

function isoDay(offset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function habitList(userId: string) {
  const habits = sql.all<{ id: string; title: string; icon: string; color: string }>(
    "SELECT id, title, icon, color FROM habits WHERE user_id = ? ORDER BY position, created_at",
    userId,
  );
  const since = isoDay(-59);
  const days = sql.all<{ habit_id: string; date: string }>(
    `SELECT hd.habit_id, hd.date FROM habit_days hd
     JOIN habits h ON h.id = hd.habit_id
     WHERE h.user_id = ? AND hd.date >= ?`,
    userId,
    since,
  );
  const byHabit = new Map<string, string[]>();
  for (const d of days) {
    const list = byHabit.get(d.habit_id) ?? [];
    list.push(d.date);
    byHabit.set(d.habit_id, list);
  }
  const today = isoDay();
  return habits.map((h) => {
    const dates = (byHabit.get(h.id) ?? []).sort();
    // streak: bugün dahil geriye doğru kesintisiz gün sayısı
    let streak = 0;
    const set = new Set(dates);
    let cursor = today;
    if (!set.has(cursor)) cursor = isoDay(-1); // bugün henüz yapılmadıysa seri dünden sayılır
    while (set.has(cursor)) {
      streak += 1;
      const d = new Date(`${cursor}T12:00:00`);
      d.setDate(d.getDate() - 1);
      cursor = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }
    return { ...h, title: decryptField(h.title) ?? "", days: dates, streak, todayDone: set.has(today) };
  });
}

habitsRouter.get("/", (req, res) => {
  const habits = habitList(req.user!.id);
  const today = isoDay();
  const totalCompleted = sql.get<{ c: number }>(
    `SELECT COUNT(*) AS c FROM habit_days hd JOIN habits h ON h.id = hd.habit_id WHERE h.user_id = ?`,
    req.user!.id,
  );
  res.json({
    habits,
    summary: {
      today,
      todayDone: habits.filter((h) => h.todayDone).length,
      total: habits.length,
      bestStreak: habits.reduce((max, h) => Math.max(max, h.streak), 0),
      totalCompleted: totalCompleted?.c ?? 0,
    },
  });
});

habitsRouter.post("/", validate(schemas.habitCreate), enforceLimit("habits"), (req, res) => {
  const d = res.locals.data;
  const id = crypto.randomUUID();
  const max = sql.get<{ m: number }>(
    "SELECT COALESCE(MAX(position), -1) AS m FROM habits WHERE user_id = ?",
    req.user!.id,
  );
  sql.run(
    "INSERT INTO habits (id, user_id, title, icon, color, position) VALUES (?, ?, ?, ?, ?, ?)",
    id,
    req.user!.id,
    encryptField(d.title),
    d.icon,
    d.color,
    (max?.m ?? -1) + 1,
  );
  res.status(201).json({ ok: true });
});

habitsRouter.patch("/:id", validate(schemas.habitUpdate), (req, res) => {
  const existing = sql.get<{ title: string; icon: string; color: string }>(
    "SELECT title, icon, color FROM habits WHERE id = ? AND user_id = ?",
    req.params.id,
    req.user!.id,
  );
  if (!existing) {
    res.status(404).json({ error: "Alışkanlık bulunamadı." });
    return;
  }
  const d = res.locals.data;
  sql.run(
    "UPDATE habits SET title = ?, icon = ?, color = ? WHERE id = ? AND user_id = ?",
    encryptField(d.title ?? decryptField(existing.title) ?? ""),
    d.icon ?? existing.icon,
    d.color ?? existing.color,
    req.params.id,
    req.user!.id,
  );
  res.json({ ok: true });
});

/** Bir günü işaretler/kaldırır. Geçmiş ve bugün geçerli; gelecek tarihler reddedilir. */
habitsRouter.post("/:id/toggle", validate(schemas.habitToggle), (req, res) => {
  const habit = sql.get<{ id: string }>(
    "SELECT id FROM habits WHERE id = ? AND user_id = ?",
    req.params.id,
    req.user!.id,
  );
  if (!habit) {
    res.status(404).json({ error: "Alışkanlık bulunamadı." });
    return;
  }
  const { date } = res.locals.data;
  const today = isoDay();
  if (date > today) {
    res.status(400).json({ error: "Gelecek bir gün işaretlenemez." });
    return;
  }
  if (date < isoDay(-365)) {
    res.status(400).json({ error: "Çok eski bir tarih seçilemez." });
    return;
  }
  const existing = sql.get<{ habit_id: string }>(
    "SELECT habit_id FROM habit_days WHERE habit_id = ? AND date = ?",
    habit.id,
    date,
  );
  if (existing) {
    sql.run("DELETE FROM habit_days WHERE habit_id = ? AND date = ?", habit.id, date);
    res.json({ done: false });
  } else {
    sql.run("INSERT INTO habit_days (habit_id, date) VALUES (?, ?)", habit.id, date);
    res.json({ done: true });
  }
});

habitsRouter.delete("/:id", (req, res) => {
  const result = sql.run(
    "DELETE FROM habits WHERE id = ? AND user_id = ?",
    req.params.id,
    req.user!.id,
  );
  if (result.changes === 0) {
    res.status(404).json({ error: "Alışkanlık bulunamadı." });
    return;
  }
  res.json({ ok: true });
});
