import { Router } from "express";
import { sql } from "../db.js";
import { requireAuth } from "../auth/sessions.js";
import { encryptField } from "../crypto.js";
import { logEvent } from "../logs.js";
import { schemas, validate } from "../validate.js";

export const settingsRouter = Router();
settingsRouter.use(requireAuth);

settingsRouter.put("/profile", validate(schemas.profileUpdate), (req, res) => {
  sql.run(
    "UPDATE users SET name = ?, updated_at = datetime('now') WHERE id = ?",
    encryptField(res.locals.data.name),
    req.user!.id,
  );
  logEvent("settings", "Profil guncellendi", { userId: req.user!.id, ip: req.ip });
  res.json({ ok: true });
});

settingsRouter.put("/prefs", validate(schemas.prefsUpdate), (req, res) => {
  const current = JSON.parse(req.user!.prefs || "{}");
  const next = { ...current, ...res.locals.data };
  sql.run(
    "UPDATE users SET prefs = ?, updated_at = datetime('now') WHERE id = ?",
    JSON.stringify(next),
    req.user!.id,
  );
  if (typeof res.locals.data.dailyGoal === "number") {
    sql.run("UPDATE users SET daily_goal = ? WHERE id = ?", res.locals.data.dailyGoal, req.user!.id);
  }
  res.json({ ok: true, prefs: next });
});
