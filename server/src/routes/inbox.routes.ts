import fs from "node:fs";
import path from "node:path";
import { Router, type Request, type Response } from "express";
import multer from "multer";
import { sql } from "../db.js";
import { config } from "../config.js";
import { requireAuth } from "../auth/sessions.js";
import { decryptField, encryptField, encryptBuffer, decryptBuffer } from "../crypto.js";
import { enforceLimit } from "../plans.js";
import { logEvent } from "../logs.js";
import { schemas, validate } from "../validate.js";

export const inboxRouter = Router();
export const attachmentsRouter = Router();
inboxRouter.use(requireAuth);
attachmentsRouter.use(requireAuth);

/** Sadece bellekte tutar; dosya diske magic-byte kontrolünden SONRA yazılır. */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

const MIME_BY_KIND: Record<string, string> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};

/** İçeriğin gerçek türünü uzantıya değil ilk baytlarına (magic bytes) göre belirler. */
function sniffKind(buf: Buffer): string | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  )
    return "png";
  if (
    buf.length >= 12 &&
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  )
    return "webp";
  if (buf.length >= 5 && buf.toString("ascii", 0, 5) === "%PDF-") return "pdf";
  return null;
}

interface InboxRow {
  id: string;
  content: string;
  source: string;
  status: string;
  attachment_id: string | null;
  created_at: string;
}

function listItems(userId: string) {
  const rows = sql.all<InboxRow>(
    "SELECT * FROM inbox_items WHERE user_id = ? ORDER BY created_at DESC",
    userId,
  );
  const atts = sql.all<{ id: string; mime: string; original_name: string }>(
    "SELECT id, mime, original_name FROM attachments WHERE user_id = ?",
    userId,
  );
  const attMap = new Map(atts.map((a) => [a.id, a]));
  return rows.map((row) => ({
    id: row.id,
    content: decryptField(row.content) ?? "",
    source: row.source,
    status: row.status,
    attachment: row.attachment_id && attMap.has(row.attachment_id)
      ? {
          id: row.attachment_id,
          mime: attMap.get(row.attachment_id)!.mime,
          original_name: decryptField(attMap.get(row.attachment_id)!.original_name) ?? "",
        }
      : null,
    createdAt: row.created_at,
  }));
}

inboxRouter.get("/", (req, res) => {
  res.json({ items: listItems(req.user!.id) });
});

/** Metin yakalama (JSON) veya fotoğraf yakalama (multipart, alan adı: file). */
inboxRouter.post("/", upload.single("file"), enforceLimit("inbox"), (req, res) => {
  if (req.file) {
    const content = String(req.body?.content ?? "").trim().slice(0, 1000) || "Fotoğraf notu";
    const kind = sniffKind(req.file.buffer);
    if (!kind) {
      res.status(415).json({ error: "Sadece JPG, PNG, WEBP fotoğraf veya PDF dosyaları yüklenebilir." });
      return;
    }
    // Dosya yükleme limiti (yalnızca dosyalı isteklerde uygulanır)
    const uploadCount = sql.get<{ c: number }>(
      "SELECT COUNT(*) AS c FROM attachments WHERE user_id = ?",
      req.user!.id,
    );
    const uploadLimits: Record<string, number> = { free: 10, pro: 500, max: 1000000 };
    if ((uploadCount?.c ?? 0) >= (uploadLimits[req.user!.plan] ?? 10)) {
      res.status(403).json({
        error: "Fotoğraf limitine ulaştın. Pro planına geçerek devam edebilirsin.",
        code: "plan_limit",
        resource: "uploads",
      });
      return;
    }
    const attachmentId = crypto.randomUUID();
    const storedName = `${attachmentId}.${kind}`;
    const userDir = path.join(config.uploadsDir, req.user!.id);
    fs.mkdirSync(userDir, { recursive: true });
    // Dosya diskte AES-256-GCM ile şifreli tutulur.
    fs.writeFileSync(path.join(userDir, storedName), encryptBuffer(req.file.buffer));
    logEvent("upload", "Fotograf yuklendi", {
      userId: req.user!.id,
      ip: req.ip,
      meta: { size: req.file.buffer.length, mime: MIME_BY_KIND[kind] },
    });

    sql.run(
      "INSERT INTO attachments (id, user_id, stored_name, original_name, mime, size) VALUES (?, ?, ?, ?, ?, ?)",
      attachmentId,
      req.user!.id,
      storedName,
      encryptField(path.basename(String(req.file.originalname || "fotograf")).slice(0, 120)),
      MIME_BY_KIND[kind],
      req.file.buffer.length,
    );
    sql.run(
      "INSERT INTO inbox_items (id, user_id, content, source, status, attachment_id) VALUES (?, ?, ?, 'foto', 'duzenlenmedi', ?)",
      crypto.randomUUID(),
      req.user!.id,
      encryptField(content),
      attachmentId,
    );
    res.status(201).json({ ok: true });
    return;
  }

  const parsed = schemas.inboxCreate.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Geçersiz istek" });
    return;
  }
  sql.run(
    "INSERT INTO inbox_items (id, user_id, content, source, status) VALUES (?, ?, ?, ?, 'duzenlenmedi')",
    crypto.randomUUID(),
    req.user!.id,
    encryptField(parsed.data.content),
    parsed.data.source,
  );
  res.status(201).json({ ok: true });
});

inboxRouter.patch("/:id", validate(schemas.inboxUpdate), (req, res) => {
  const d = res.locals.data;
  const result = sql.run(
    "UPDATE inbox_items SET content = ? WHERE id = ? AND user_id = ?",
    encryptField(d.content ?? ""),
    req.params.id,
    req.user!.id,
  );
  if (result.changes === 0) {
    res.status(404).json({ error: "Öğe bulunamadı." });
    return;
  }
  res.json({ ok: true });
});

/** Yakalanan öğeyi gerçek bir göreve dönüştürür. */
inboxRouter.post("/:id/convert", validate(schemas.inboxConvert), (req, res) => {
  const item = sql.get<InboxRow>(
    "SELECT * FROM inbox_items WHERE id = ? AND user_id = ?",
    req.params.id,
    req.user!.id,
  );
  if (!item) {
    res.status(404).json({ error: "Öğe bulunamadı." });
    return;
  }
  const d = res.locals.data;
  const taskId = crypto.randomUUID();
  sql.run(
    `INSERT INTO tasks (id, user_id, title, category, priority, due_date)
     VALUES (?, ?, ?, ?, 'orta', ?)`,
    taskId,
    req.user!.id,
    encryptField((decryptField(item.content) ?? "").slice(0, 180)),
    d.category,
    d.dueDate ?? null,
  );
  sql.run(
    "UPDATE inbox_items SET status = 'gorev' WHERE id = ? AND user_id = ?",
    req.params.id,
    req.user!.id,
  );
  res.status(201).json({ ok: true, taskId });
});

inboxRouter.delete("/:id", (req, res) => {
  const item = sql.get<InboxRow>(
    "SELECT * FROM inbox_items WHERE id = ? AND user_id = ?",
    req.params.id,
    req.user!.id,
  );
  if (!item) {
    res.status(404).json({ error: "Öğe bulunamadı." });
    return;
  }
  if (item.attachment_id) {
    const att = sql.get<{ stored_name: string }>(
      "SELECT stored_name FROM attachments WHERE id = ? AND user_id = ?",
      item.attachment_id,
      req.user!.id,
    );
    if (att) {
      sql.run("DELETE FROM attachments WHERE id = ?", item.attachment_id);
      const filePath = path.join(config.uploadsDir, req.user!.id, att.stored_name);
      fs.promises.unlink(filePath).catch(() => undefined);
    }
  }
  sql.run("DELETE FROM inbox_items WHERE id = ? AND user_id = ?", req.params.id, req.user!.id);
  res.json({ ok: true });
});

/** Ek dosyaları yalnızca sahibi ve denetlenmiş mime ile indirebilir. */
attachmentsRouter.get("/:id", (req: Request, res: Response) => {
  const att = sql.get<{ stored_name: string; mime: string }>(
    "SELECT stored_name, mime FROM attachments WHERE id = ? AND user_id = ?",
    req.params.id,
    req.user!.id,
  );
  if (!att) {
    res.status(404).json({ error: "Dosya bulunamadı." });
    return;
  }
  // path.basename: stored_name asla dizin bileşeni içermemeli, savunma olarak yine de uygula.
  const filePath = path.join(config.uploadsDir, req.user!.id, path.basename(att.stored_name));
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: "Dosya bulunamadı." });
    return;
  }
  res.setHeader("Content-Type", att.mime);
  res.setHeader("Cache-Control", "private, max-age=3600");
  res.setHeader("Content-Disposition", 'inline; filename="ek"');
  const blob = fs.readFileSync(filePath);
  const plain = decryptBuffer(blob);
  if (!plain) {
    res.status(500).json({ error: "Dosya okunamadı." });
    return;
  }
  res.send(plain);
});
