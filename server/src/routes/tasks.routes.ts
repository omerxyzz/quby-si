import { Router } from "express";
import { sql } from "../db.js";
import { requireAuth } from "../auth/sessions.js";
import { decryptField, encryptField } from "../crypto.js";
import { enforceLimit } from "../plans.js";
import { schemas, validate } from "../validate.js";

export const tasksRouter = Router();
tasksRouter.use(requireAuth);

interface TaskRow {
  id: string;
  title: string;
  notes: string | null;
  category: string;
  priority: string;
  due_date: string | null;
  due_time: string | null;
  completed: number;
  created_at: string;
  updated_at: string;
}

function shapeTask(task: TaskRow, subtasks: { id: string; title: string; done: number; position: number }[]) {
  return {
    id: task.id,
    title: decryptField(task.title) ?? "",
    notes: decryptField(task.notes),
    category: task.category,
    priority: task.priority,
    dueDate: task.due_date,
    dueTime: task.due_time,
    completed: task.completed === 1,
    subtasks: subtasks.map((s) => ({ id: s.id, title: decryptField(s.title) ?? s.title, done: s.done === 1 })),
    createdAt: task.created_at,
    updatedAt: task.updated_at,
  };
}

tasksRouter.get("/", (req, res) => {
  const tasks = sql.all<TaskRow>(
    "SELECT * FROM tasks WHERE user_id = ? ORDER BY completed ASC, due_date IS NULL, due_date ASC, created_at DESC",
    req.user!.id,
  );
  const subtasks = sql.all<{ task_id: string; id: string; title: string; done: number; position: number }>(
    `SELECT st.task_id, st.id, st.title, st.done, st.position FROM subtasks st
     JOIN tasks t ON t.id = st.task_id WHERE t.user_id = ? ORDER BY st.position`,
    req.user!.id,
  );
  const byTask = new Map<string, typeof subtasks>();
  for (const s of subtasks) {
    const list = byTask.get(s.task_id) ?? [];
    list.push(s);
    byTask.set(s.task_id, list);
  }
  res.json({ tasks: tasks.map((t) => shapeTask(t, byTask.get(t.id) ?? [])) });
});

tasksRouter.post("/", validate(schemas.taskCreate), enforceLimit("tasks"), (req, res) => {
  const d = res.locals.data;
  const id = crypto.randomUUID();
  sql.run(
    `INSERT INTO tasks (id, user_id, title, notes, category, priority, due_date, due_time)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    req.user!.id,
    encryptField(d.title),
    encryptField(d.notes ?? null),
    d.category,
    d.priority,
    d.dueDate ?? null,
    d.dueTime ?? null,
  );
  const task = sql.get<TaskRow>("SELECT * FROM tasks WHERE id = ? AND user_id = ?", id, req.user!.id);
  res.status(201).json({ task: shapeTask(task!, []) });
});

tasksRouter.patch("/:id", validate(schemas.taskUpdate), (req, res) => {
  const d = res.locals.data;
  const existing = sql.get<TaskRow>(
    "SELECT * FROM tasks WHERE id = ? AND user_id = ?",
    req.params.id,
    req.user!.id,
  );
  if (!existing) {
    res.status(404).json({ error: "Görev bulunamadı." });
    return;
  }
  sql.run(
    `UPDATE tasks SET
       title = ?, notes = ?, category = ?, priority = ?, due_date = ?, due_time = ?, completed = ?,
       updated_at = datetime('now')
     WHERE id = ? AND user_id = ?`,
    encryptField(d.title ?? decryptField(existing.title) ?? ""),
    d.notes !== undefined ? encryptField(d.notes) : existing.notes,
    d.category ?? existing.category,
    d.priority ?? existing.priority,
    d.dueDate !== undefined ? d.dueDate : existing.due_date,
    d.dueTime !== undefined ? d.dueTime : existing.due_time,
    d.completed !== undefined ? (d.completed ? 1 : 0) : existing.completed,
    req.params.id,
    req.user!.id,
  );
  const task = sql.get<TaskRow>("SELECT * FROM tasks WHERE id = ?", req.params.id);
  const subs = sql.all<{ id: string; title: string; done: number; position: number }>(
    "SELECT id, title, done, position FROM subtasks WHERE task_id = ? ORDER BY position",
    req.params.id,
  );
  res.json({ task: shapeTask(task!, subs) });
});

tasksRouter.post("/:id/toggle", (req, res) => {
  const result = sql.run(
    "UPDATE tasks SET completed = 1 - completed, updated_at = datetime('now') WHERE id = ? AND user_id = ?",
    req.params.id,
    req.user!.id,
  );
  if (result.changes === 0) {
    res.status(404).json({ error: "Görev bulunamadı." });
    return;
  }
  const task = sql.get<TaskRow>("SELECT * FROM tasks WHERE id = ?", req.params.id);
  res.json({ completed: task!.completed === 1 });
});

tasksRouter.delete("/:id", (req, res) => {
  const result = sql.run(
    "DELETE FROM tasks WHERE id = ? AND user_id = ?",
    req.params.id,
    req.user!.id,
  );
  if (result.changes === 0) {
    res.status(404).json({ error: "Görev bulunamadı." });
    return;
  }
  res.json({ ok: true });
});

tasksRouter.post("/:id/subtasks", validate(schemas.subtaskCreate), (req, res) => {
  const task = sql.get<{ id: string }>(
    "SELECT id FROM tasks WHERE id = ? AND user_id = ?",
    req.params.id,
    req.user!.id,
  );
  if (!task) {
    res.status(404).json({ error: "Görev bulunamadı." });
    return;
  }
  const id = crypto.randomUUID();
  const max = sql.get<{ m: number }>(
    "SELECT COALESCE(MAX(position), -1) AS m FROM subtasks WHERE task_id = ?",
    req.params.id,
  );
  sql.run(
    "INSERT INTO subtasks (id, task_id, title, done, position) VALUES (?, ?, ?, 0, ?)",
    id,
    req.params.id,
    encryptField(res.locals.data.title),
    (max?.m ?? -1) + 1,
  );
  res.status(201).json({ subtask: { id, title: res.locals.data.title, done: false } });
});

tasksRouter.patch("/subtasks/:subId", (req, res) => {
  const row = sql.get<{ id: string; title: string; done: number }>(
    `SELECT st.id, st.title, st.done FROM subtasks st
     JOIN tasks t ON t.id = st.task_id WHERE st.id = ? AND t.user_id = ?`,
    req.params.subId,
    req.user!.id,
  );
  if (!row) {
    res.status(404).json({ error: "Alt görev bulunamadı." });
    return;
  }
  const done = typeof req.body?.done === "boolean" ? req.body.done : row.done === 1;
  const plainTitle =
    typeof req.body?.title === "string" && req.body.title.trim()
      ? req.body.title.trim().slice(0, 180)
      : decryptField(row.title) ?? row.title;
  sql.run("UPDATE subtasks SET done = ?, title = ? WHERE id = ?", done ? 1 : 0, encryptField(plainTitle), row.id);
  sql.run("UPDATE tasks SET updated_at = datetime('now') WHERE id = (SELECT task_id FROM subtasks WHERE id = ?)", row.id);
  res.json({ subtask: { id: row.id, title: plainTitle, done } });
});

tasksRouter.delete("/subtasks/:subId", (req, res) => {
  const result = sql.run(
    `DELETE FROM subtasks WHERE id = ? AND task_id IN (SELECT id FROM tasks WHERE user_id = ?)`,
    req.params.subId,
    req.user!.id,
  );
  if (result.changes === 0) {
    res.status(404).json({ error: "Alt görev bulunamadı." });
    return;
  }
  res.json({ ok: true });
});
