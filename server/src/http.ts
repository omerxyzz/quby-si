import fs from "node:fs";
import path from "node:path";
import express, { type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { config } from "./config.js";
import { attachUser, requireAuth as requireAuthWrapper } from "./auth/sessions.js";
import { authRouter } from "./routes/auth.routes.js";
import { tasksRouter } from "./routes/tasks.routes.js";
import { eventsRouter } from "./routes/events.routes.js";
import { notesRouter } from "./routes/notes.routes.js";
import { inboxRouter, attachmentsRouter } from "./routes/inbox.routes.js";
import { habitsRouter } from "./routes/habits.routes.js";
import { studyRouter } from "./routes/study.routes.js";
import { settingsRouter } from "./routes/settings.routes.js";
import { dashboardRouter } from "./routes/dashboard.routes.js";
import { adminRouter } from "./routes/admin.routes.js";
import { aiRouter } from "./routes/ai.routes.js";
import { cardsRouter } from "./routes/cards.routes.js";
import { notificationsRouter } from "./routes/notifications.routes.js";
import { analyticsRouter } from "./routes/analytics.routes.js";
import { localizeHtml } from "./seo.js";

export function buildApp() {
  const app = express();

  app.disable("x-powered-by");
  // Reverse proxy YALNIZCA üretimde var: dev/direct erişimde X-Forwarded-For
  // güvenilmez olduğu için rate limit IP sahteciliğine kapalı olmalı.
  if (config.isProd) app.set("trust proxy", 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          fontSrc: ["'self'"],
          imgSrc: ["'self'", "data:", "blob:"],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
        },
      },
      crossOriginEmbedderPolicy: false,
      referrerPolicy: { policy: "same-origin" },
    }),
  );

  // JSON gövde sınırı: büyük yüklerle bellek tükenmesini önler.
  app.use("/api", express.json({ limit: "1mb" }));

  // Basit CSRF savunması: durum değiştiren API çağrıları özel başlık ister.
  // Cross-origin istekler bu başlığı preflight olmadan set edemez (CORS politikası yok).
  app.use("/api", (req: Request, res: Response, next: NextFunction) => {
    if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") return next();
    // Analitik toplayıcı: sendBeacon özel başlık gönderemez; kendi limitiyle korunur.
    if (req.path === "/analytics/track") return next();
    if (req.headers["x-requested-with"] === "fetch") return next();
    res.status(403).json({ error: "Geçersiz istek başlığı (CSRF koruması)." });
  });

  // Sağlık kontrolü (izleme/ops) — kimlik gerektirmez, veri sızdırmaz.
  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Genel hız sınırı
  app.use(
    "/api",
    rateLimit({
      windowMs: 5 * 60 * 1000,
      limit: 400,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: "Çok fazla istek gönderdin. Biraz bekleyip tekrar dene." },
    }),
  );

  // Kimlik işlemleri daha sıkı sınırlandı (başarılı istekler limiti tüketmez)
  const authLimit = (limit: number, windowMs: number, message: string, skipSuccessful = false) =>
    rateLimit({
      windowMs,
      limit,
      standardHeaders: true,
      legacyHeaders: false,
      skipSuccessfulRequests: skipSuccessful,
      message: { error: message },
    });

  app.post("/api/auth/login", authLimit(10, 15 * 60 * 1000, "Çok fazla giriş denemesi. 15 dakika sonra tekrar dene.", true));
  app.post("/api/auth/register", authLimit(5, 60 * 60 * 1000, "Çok fazla kayıt denemesi. Bir saat sonra tekrar dene."));
  app.post("/api/auth/resend", authLimit(3, 60 * 60 * 1000, "Doğrulama e-postası çok sık istendi. Bir saat sonra tekrar dene."));
  app.post("/api/auth/forgot", authLimit(5, 60 * 60 * 1000, "Şifre sıfırlama çok sık istendi. Bir saat sonra tekrar dene."));
  app.post("/api/inbox", authLimit(30, 60 * 60 * 1000, "Çok fazla yükleme. Biraz bekleyip tekrar dene."));
  app.post("/api/analytics/track", authLimit(240, 5 * 60 * 1000, "Çok fazla istek."));

  app.use(attachUser);

  app.use("/api/auth", authRouter);
  app.use("/api/tasks", tasksRouter);
  app.use("/api/events", eventsRouter);
  app.use("/api/notes", notesRouter);
  app.use("/api/inbox", inboxRouter);
  app.use("/api/attachments", attachmentsRouter);
  app.use("/api/habits", habitsRouter);
  app.use("/api/study", studyRouter);
  app.use("/api/settings", settingsRouter);
  app.use("/api/dashboard", dashboardRouter);
  app.use("/api/admin", requireAuthWrapper, adminRouter);
  app.use("/api/ai", authLimit(30, 5 * 60 * 1000, "AI istekleri çok sık. Biraz bekleyip tekrar dene."), aiRouter);
  app.use("/api/cards", cardsRouter);
  app.use("/api/notifications", notificationsRouter);
  app.use("/api/analytics", analyticsRouter);

  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({ error: "Böyle bir uç nokta yok." });
  });

  // Üretimde derlenmiş frontend'i aynı origin'den servis et (tek origin = cookie/CSS basitliği).
  if (fs.existsSync(config.frontendDist)) {
    app.use(express.static(config.frontendDist, { maxAge: "1h", index: false }));
    // /en/ ve /de/ yolları sunucu tarafında yerelleştirilmiş HTML alır (SEO).
    app.get(/^(?!\/api).*/, (_req: Request, res: Response) => {
      const indexPath = path.join(config.frontendDist, "index.html");
      let html = fs.readFileSync(indexPath, "utf8");
      const langMatch = _req.path.toLowerCase().match(/^\/(en|de)(\/|$)/);
      if (langMatch) {
        html = localizeHtml(html, langMatch[1] as "en" | "de");
      }
      res.type("html").send(html);
    });
  }

  // Hata işleyici: ayrıntıları sızdırmaz, her zaman JSON döner.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: Error & { status?: number; code?: string; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
    if (err.code === "LIMIT_FILE_SIZE") {
      res.status(413).json({ error: "Dosya çok büyük." });
      return;
    }
    if (err.type === "entity.parse.failed" || err.type === "entity.too.large") {
      res.status(400).json({ error: "Geçersiz veya çok büyük istek gövdesi." });
      return;
    }
    console.error("[hata]", err.message);
    res.status(err.status && err.status >= 400 ? err.status : 500).json({
      error: config.isProd ? "Sunucu hatası oluştu." : `Sunucu hatası: ${err.message}`,
    });
  });

  return app;
}
