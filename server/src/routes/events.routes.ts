import { Router } from "express";
import { sql } from "../db.js";
import { requireAuth } from "../auth/sessions.js";
import { decryptField, encryptField } from "../crypto.js";
import { enforceLimit } from "../plans.js";
import { DATE_RE, schemas, validate } from "../validate.js";

export const eventsRouter = Router();
eventsRouter.use(requireAuth);

interface EventRow {
  id: string;
  title: string;
  date: string;
  start_time: string;
  end_time: string;
  category: string;
}

const shape = (e: EventRow) => ({
  id: e.id,
  title: decryptField(e.title) ?? "",
  date: e.date,
  start: e.start_time,
  end: e.end_time,
  category: e.category,
});

eventsRouter.get("/", (req, res) => {
  const { from, to } = req.query;
  let rows: EventRow[];
  if (typeof from === "string" && typeof to === "string" && DATE_RE.test(from) && DATE_RE.test(to)) {
    rows = sql.all<EventRow>(
      "SELECT * FROM events WHERE user_id = ? AND date >= ? AND date <= ? ORDER BY date, start_time",
      req.user!.id,
      from,
      to,
    );
  } else {
    rows = sql.all<EventRow>(
      "SELECT * FROM events WHERE user_id = ? ORDER BY date, start_time",
      req.user!.id,
    );
  }
  res.json({ events: rows.map(shape) });
});

eventsRouter.post("/", validate(schemas.eventCreate), enforceLimit("events"), (req, res) => {
  const d = res.locals.data;
  if (d.end <= d.start) {
    res.status(400).json({ error: "Bitiş saati başlangıçtan sonra olmalı." });
    return;
  }
  const id = crypto.randomUUID();
  sql.run(
    "INSERT INTO events (id, user_id, title, date, start_time, end_time, category) VALUES (?, ?, ?, ?, ?, ?, ?)",
    id,
    req.user!.id,
    encryptField(d.title),
    d.date,
    d.start,
    d.end,
    d.category,
  );
  const row = sql.get<EventRow>("SELECT * FROM events WHERE id = ?", id);
  res.status(201).json({ event: shape(row!) });
});

eventsRouter.patch("/:id", validate(schemas.eventUpdate), (req, res) => {
  const existing = sql.get<EventRow>(
    "SELECT * FROM events WHERE id = ? AND user_id = ?",
    req.params.id,
    req.user!.id,
  );
  if (!existing) {
    res.status(404).json({ error: "Etkinlik bulunamadı." });
    return;
  }
  const d = res.locals.data;
  const next = {
    title: d.title ?? decryptField(existing.title) ?? "",
    date: d.date ?? existing.date,
    start: d.start ?? existing.start_time,
    end: d.end ?? existing.end_time,
    category: d.category ?? existing.category,
  };
  if (next.end <= next.start) {
    res.status(400).json({ error: "Bitiş saati başlangıçtan sonra olmalı." });
    return;
  }
  sql.run(
    "UPDATE events SET title = ?, date = ?, start_time = ?, end_time = ?, category = ? WHERE id = ? AND user_id = ?",
    encryptField(next.title),
    next.date,
    next.start,
    next.end,
    next.category,
    req.params.id,
    req.user!.id,
  );
  res.json({ event: { id: existing.id, ...next } });
});

eventsRouter.delete("/:id", (req, res) => {
  const result = sql.run(
    "DELETE FROM events WHERE id = ? AND user_id = ?",
    req.params.id,
    req.user!.id,
  );
  if (result.changes === 0) {
    res.status(404).json({ error: "Etkinlik bulunamadı." });
    return;
  }
  res.json({ ok: true });
});
