import { Router } from "express";
import { sql } from "../db.js";
import { requireAuth } from "../auth/sessions.js";
import { decryptField, encryptField } from "../crypto.js";
import { enforceLimit } from "../plans.js";
import { schemas, validate } from "../validate.js";

export const studyRouter = Router();
studyRouter.use(requireAuth);

function isoDay(offset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Pazartesi başlangıçlı hafta aralığı. */
function weekRange(reference = new Date()): { from: string; to: string } {
  const dayIdx = (reference.getDay() + 6) % 7;
  const monday = new Date(reference);
  monday.setDate(reference.getDate() - dayIdx);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { from: fmt(monday), to: fmt(sunday) };
}

studyRouter.get("/overview", (req, res) => {
  const userId = req.user!.id;
  const { from, to } = weekRange();

  const subjects = sql.all<{ id: string; name: string; weekly_goal_min: number }>(
    "SELECT id, name, weekly_goal_min FROM subjects WHERE user_id = ? ORDER BY created_at",
    userId,
  );
  const blocks = sql.all<{ subject_id: string; weekday: number; start_time: string; end_time: string }>(
    `SELECT sb.subject_id, sb.weekday, sb.start_time, sb.end_time FROM study_blocks sb
     JOIN subjects s ON s.id = sb.subject_id WHERE s.user_id = ?`,
    userId,
  );
  const minutes = sql.all<{ subject_id: string; total: number }>(
    `SELECT subject_id, SUM(minutes) AS total FROM study_sessions
     WHERE user_id = ? AND date >= ? AND date <= ? GROUP BY subject_id`,
    userId,
    from,
    to,
  );
  const todayMinutes = sql.get<{ total: number }>(
    "SELECT SUM(minutes) AS total FROM study_sessions WHERE user_id = ? AND date = ?",
    userId,
    isoDay(),
  );
  const sessionCount = sql.get<{ c: number }>(
    "SELECT COUNT(*) AS c FROM study_sessions WHERE user_id = ? AND date >= ? AND date <= ?",
    userId,
    from,
    to,
  );
  const exams = sql.all<{ id: string; title: string; exam_date: string }>(
    "SELECT id, title, exam_date FROM exams WHERE user_id = ? AND exam_date >= ? ORDER BY exam_date LIMIT 10",
    userId,
    isoDay(),
  );

  const minutesMap = new Map(minutes.map((m) => [m.subject_id, m.total ?? 0]));
  res.json({
    week: { from, to },
    weeklyMinutes: minutes.reduce((sum, m) => sum + (m.total ?? 0), 0),
    todayMinutes: todayMinutes?.total ?? 0,
    sessionsDone: sessionCount?.c ?? 0,
    goalSessions: 8,
    subjects: subjects.map((s) => ({
      id: s.id,
      name: decryptField(s.name) ?? "",
      weeklyGoalMin: s.weekly_goal_min,
      minutesThisWeek: minutesMap.get(s.id) ?? 0,
      blocks: blocks
        .filter((b) => b.subject_id === s.id)
        .map((b) => ({ weekday: b.weekday, start: b.start_time, end: b.end_time })),
    })),
    exams: exams.map((e) => ({ id: e.id, title: decryptField(e.title) ?? "", exam_date: e.exam_date })),
  });
});

studyRouter.post("/subjects", validate(schemas.subjectCreate), enforceLimit("subjects"), (req, res) => {
  const d = res.locals.data;
  const id = crypto.randomUUID();
  sql.run(
    "INSERT INTO subjects (id, user_id, name, weekly_goal_min) VALUES (?, ?, ?, ?)",
    id,
    req.user!.id,
    encryptField(d.name),
    d.weeklyGoalMin,
  );
  if (d.block) {
    sql.run(
      "INSERT INTO study_blocks (id, subject_id, weekday, start_time, end_time) VALUES (?, ?, ?, ?, ?)",
      crypto.randomUUID(),
      id,
      d.block.weekday,
      d.block.start,
      d.block.end,
    );
  }
  res.status(201).json({ ok: true, id });
});

studyRouter.patch("/subjects/:id", validate(schemas.subjectUpdate), (req, res) => {
  const existing = sql.get<{ name: string; weekly_goal_min: number }>(
    "SELECT name, weekly_goal_min FROM subjects WHERE id = ? AND user_id = ?",
    req.params.id,
    req.user!.id,
  );
  if (!existing) {
    res.status(404).json({ error: "Ders bulunamadı." });
    return;
  }
  const d = res.locals.data;
  sql.run(
    "UPDATE subjects SET name = ?, weekly_goal_min = ? WHERE id = ? AND user_id = ?",
    encryptField(d.name ?? decryptField(existing.name) ?? ""),
    d.weeklyGoalMin ?? existing.weekly_goal_min,
    req.params.id,
    req.user!.id,
  );
  res.json({ ok: true });
});

studyRouter.delete("/subjects/:id", (req, res) => {
  const result = sql.run(
    "DELETE FROM subjects WHERE id = ? AND user_id = ?",
    req.params.id,
    req.user!.id,
  );
  if (result.changes === 0) {
    res.status(404).json({ error: "Ders bulunamadı." });
    return;
  }
  res.json({ ok: true });
});

studyRouter.post("/sessions", validate(schemas.sessionCreate), (req, res) => {
  const d = res.locals.data;
  const subject = sql.get<{ id: string }>(
    "SELECT id FROM subjects WHERE id = ? AND user_id = ?",
    d.subjectId,
    req.user!.id,
  );
  if (!subject) {
    res.status(404).json({ error: "Ders bulunamadı." });
    return;
  }
  const today = isoDay();
  if (d.date > today) {
    res.status(400).json({ error: "Gelecek tarihli oturum kaydedilemez." });
    return;
  }
  const id = crypto.randomUUID();
  sql.run(
    "INSERT INTO study_sessions (id, user_id, subject_id, date, minutes) VALUES (?, ?, ?, ?, ?)",
    id,
    req.user!.id,
    d.subjectId,
    d.date,
    d.minutes,
  );
  res.status(201).json({ ok: true, session: { id, subjectId: d.subjectId, date: d.date, minutes: d.minutes } });
});

studyRouter.delete("/sessions/:id", (req, res) => {
  const result = sql.run(
    "DELETE FROM study_sessions WHERE id = ? AND user_id = ?",
    req.params.id,
    req.user!.id,
  );
  if (result.changes === 0) {
    res.status(404).json({ error: "Oturum bulunamadı." });
    return;
  }
  res.json({ ok: true });
});

studyRouter.post("/exams", validate(schemas.examCreate), (req, res) => {
  const d = res.locals.data;
  sql.run(
    "INSERT INTO exams (id, user_id, title, exam_date) VALUES (?, ?, ?, ?)",
    crypto.randomUUID(),
    req.user!.id,
    encryptField(d.title),
    d.examDate,
  );
  res.status(201).json({ ok: true });
});

studyRouter.delete("/exams/:id", (req, res) => {
  const result = sql.run(
    "DELETE FROM exams WHERE id = ? AND user_id = ?",
    req.params.id,
    req.user!.id,
  );
  if (result.changes === 0) {
    res.status(404).json({ error: "Sınav bulunamadı." });
    return;
  }
  res.json({ ok: true });
});
