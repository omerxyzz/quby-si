import { Router } from "express";
import { sql } from "../db.js";
import { requireAuth } from "../auth/sessions.js";
import { decryptField, encryptField } from "../crypto.js";
import { enforceLimit } from "../plans.js";
import { schemas, validate } from "../validate.js";

export const notesRouter = Router();
notesRouter.use(requireAuth);

interface NoteRow {
  id: string;
  title: string;
  content: string;
  category: string | null;
  updated_at: string;
}

const shape = (n: NoteRow) => ({
  id: n.id,
  title: decryptField(n.title) ?? "",
  content: decryptField(n.content) ?? "",
  category: n.category,
  updatedAt: n.updated_at,
});

notesRouter.get("/", (req, res) => {
  const rows = sql.all<NoteRow>(
    "SELECT * FROM notes WHERE user_id = ? ORDER BY updated_at DESC",
    req.user!.id,
  );
  res.json({ notes: rows.map(shape) });
});

notesRouter.post("/", validate(schemas.noteCreate), enforceLimit("notes"), (req, res) => {
  const d = res.locals.data;
  const id = crypto.randomUUID();
  sql.run(
    "INSERT INTO notes (id, user_id, title, content, category) VALUES (?, ?, ?, ?, ?)",
    id,
    req.user!.id,
    encryptField(d.title),
    encryptField(d.content ?? ""),
    d.category ?? null,
  );
  const row = sql.get<NoteRow>("SELECT * FROM notes WHERE id = ?", id);
  res.status(201).json({ note: shape(row!) });
});

notesRouter.patch("/:id", validate(schemas.noteUpdate), (req, res) => {
  const existing = sql.get<NoteRow>(
    "SELECT * FROM notes WHERE id = ? AND user_id = ?",
    req.params.id,
    req.user!.id,
  );
  if (!existing) {
    res.status(404).json({ error: "Not bulunamadı." });
    return;
  }
  const d = res.locals.data;
  sql.run(
    `UPDATE notes SET title = ?, content = ?, category = ?, updated_at = datetime('now')
     WHERE id = ? AND user_id = ?`,
    encryptField(d.title ?? decryptField(existing.title) ?? ""),
    d.content !== undefined ? encryptField(d.content) : existing.content,
    d.category !== undefined ? d.category : existing.category,
    req.params.id,
    req.user!.id,
  );
  const row = sql.get<NoteRow>("SELECT * FROM notes WHERE id = ?", req.params.id);
  res.json({ note: shape(row!) });
});

notesRouter.delete("/:id", (req, res) => {
  const result = sql.run(
    "DELETE FROM notes WHERE id = ? AND user_id = ?",
    req.params.id,
    req.user!.id,
  );
  if (result.changes === 0) {
    res.status(404).json({ error: "Not bulunamadı." });
    return;
  }
  res.json({ ok: true });
});
