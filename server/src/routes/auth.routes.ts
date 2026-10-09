import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import { sql } from "../db.js";
import { config } from "../config.js";
import { hashPassword, verifyPassword, newToken, tokenHash } from "../auth/crypto.js";
import { blindIndex, decryptField, encryptField } from "../crypto.js";
import {
  clearSessionCookie,
  createSession,
  destroySession,
  requireAuth,
} from "../auth/sessions.js";
import { buildGoogleAuthUrl, exchangeGoogleCode } from "../auth/google.js";
import { loginHintEmail, resetPasswordEmail, sendMail, verificationEmail } from "../mailer.js";
import { seedStarterData } from "../seed.js";
import { schemas, validate } from "../validate.js";
import { logEvent } from "../logs.js";
import { EDU_TRIAL_DAYS, effectivePlan, isEduEmail, PLAN_LABELS } from "../plans.js";

export const authRouter = Router();

interface UserRow {
  id: string;
  email: string;
  name: string;
  email_verified: number;
  google_id: string | null;
  password_hash: string | null;
  prefs: string;
  daily_goal: number;
  role: string;
  plan: string;
  plan_expires: number | null;
}

function publicUser(row: UserRow) {
  const plan = effectivePlan(row);
  return {
    id: row.id,
    email: decryptField(row.email) ?? "",
    name: decryptField(row.name) ?? "",
    emailVerified: row.email_verified === 1,
    hasPassword: Boolean(row.password_hash),
    hasGoogle: Boolean(row.google_id),
    role: row.role,
    plan,
    planLabel: PLAN_LABELS[plan],
    planExpires: row.plan_expires,
    prefs: JSON.parse(row.prefs || "{}"),
    dailyGoal: row.daily_goal,
  };
}

function findByEmail(email: string): UserRow | undefined {
  return sql.get<UserRow>("SELECT * FROM users WHERE email_hmac = ?", blindIndex(email));
}

function isConfiguredAdmin(email: string): boolean {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.trim().toLowerCase());
}

async function issueVerificationEmail(user: UserRow) {
  const token = newToken();
  sql.run(
    "INSERT INTO email_tokens (id, user_id, purpose, token_hash, expires_at, created_at) VALUES (?, ?, 'verify_email', ?, ?, ?)",
    crypto.randomUUID(),
    user.id,
    tokenHash(token),
    Date.now() + 24 * 60 * 60 * 1000,
    Date.now(),
  );
  const link = `${config.appUrl}/#/verify?token=${encodeURIComponent(token)}`;
  await sendMail(
    decryptField(user.email) ?? "",
    "Quby.si — e-posta adresini doğrula",
    verificationEmail(decryptField(user.name) ?? "", link),
  );
}

/** Kayıt — kullanıcı sayımı (enumeration) önlemek için her zaman aynı yanıtı döner. */
authRouter.post("/register", validate(schemas.register), async (req, res, next) => {
  try {
    const { name, email, password } = res.locals.data;
    const existing = findByEmail(email);
    if (existing) {
      await sendMail(
        email,
        "Quby.si — bu e-posta ile bir hesabın var",
        loginHintEmail(config.appUrl),
      );
      logEvent("auth", "Mevcut e-posta ile tekrar kayıt denemesi", {
        userId: existing.id,
        ip: req.ip,
        level: "warn",
      });
      res.json({
        ok: true,
        message: "Kayıt alındı. E-posta adresini doğrulamak için kutunu kontrol et.",
      });
      return;
    }
    const edu = isEduEmail(email);
    const id = crypto.randomUUID();
    sql.run(
      `INSERT INTO users (id, email, email_hmac, name, password_hash, email_verified, role, plan, plan_expires)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      encryptField(email),
      blindIndex(email),
      encryptField(name),
      hashPassword(password),
      // Yalnızca .edu adresleri e-posta doğrulaması ister (ücretsiz Pro denemesi için);
      // normal hesaplar doğrudan doğrulanmış olarak açılır.
      edu ? 0 : 1,
      isConfiguredAdmin(email) ? "admin" : "user",
      edu ? "pro" : "free",
      edu ? Date.now() + EDU_TRIAL_DAYS * 24 * 60 * 60 * 1000 : null,
    );
    seedStarterData(id);
    const user = sql.get<UserRow>("SELECT * FROM users WHERE id = ?", id)!;
    if (edu) await issueVerificationEmail(user);
    logEvent("auth", edu ? "Yeni kayıt (edu, Pro denemesi)" : "Yeni kayıt", {
      userId: id,
      ip: req.ip,
      meta: { plan: edu ? "pro-trial" : "free" },
    });
    res.json({
      ok: true,
      verified: !edu,
      message: edu
        ? "Kayıt alındı. E-posta adresini doğrulamak için kutunu kontrol et."
        : "Hesabın hazır! Artık giriş yapabilirsin.",
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/login", validate(schemas.login), async (req, res, next) => {
  try {
    const { email, password } = res.locals.data;
    const user = findByEmail(email);
    const ok = user?.password_hash
      ? verifyPassword(password, user.password_hash)
      : false;
    if (!user || !ok) {
      await new Promise((r) => setTimeout(r, 250 + Math.random() * 150));
      logEvent("auth", "Başarısız giriş denemesi", {
        userId: user?.id ?? null,
        ip: req.ip,
        level: "warn",
      });
      res.status(401).json({ error: "E-posta veya şifre hatalı." });
      return;
    }
    if (user.email_verified !== 1) {
      res.status(403).json({
        error: "E-posta adresini doğrulaman gerekiyor. Kutunu kontrol et.",
      });
      return;
    }
    if (isConfiguredAdmin(email) && user.role !== "admin") {
      sql.run("UPDATE users SET role = 'admin' WHERE id = ?", user.id);
      logEvent("admin", "Yönetici rolü atandı", { userId: user.id, ip: req.ip, level: "alert" });
    }
    sql.run("UPDATE users SET last_login_at = ? WHERE id = ?", Date.now(), user.id);
    const token = createSession(res, user.id);
    logEvent("auth", "Giriş yapıldı", { userId: user.id, ip: req.ip });
    res.json({ ok: true, token }); // token: mobil uygulama Bearer olarak kullanır (web cookie kullanır)
  } catch (err) {
    next(err);
  }
});

authRouter.post("/logout", (req, res) => {
  const userId = req.user?.id;
  destroySession(req, res);
  if (userId) logEvent("auth", "Çıkış yapıldı", { userId, ip: req.ip });
  res.json({ ok: true });
});

/**
 * Kendi hesabını sil (KVKK + mağaza gereksinimi: uygulama içinden hesap silme).
 * Onay için geçerli şifre ister; tüm veriler kaskadla ve dosyalarla birlikte silinir.
 */
authRouter.delete("/me", requireAuth, validate(schemas.login), (req, res) => {
  const user = sql.get<{ id: string; password_hash: string | null }>(
    "SELECT id, password_hash FROM users WHERE id = ?",
    req.user!.id,
  );
  if (!user) {
    res.status(404).json({ error: "Kullanıcı bulunamadı." });
    return;
  }
  // Google hesabında şifre yoktur; şifreli hesaplarda şifre doğrulanır.
  if (user.password_hash && !verifyPassword(res.locals.data.password, user.password_hash)) {
    res.status(401).json({ error: "Şifre hatalı; silme onayı için doğru şifreni gir." });
    return;
  }
  destroySession(req, res);
  sql.run("DELETE FROM users WHERE id = ?", user.id);
  try {
    fs.rmSync(path.join(config.uploadsDir, user.id), { recursive: true, force: true });
  } catch {
    /* klasör yoksa sorun değil */
  }
  logEvent("auth", "Hesap kendi isteğiyle silindi (KVKK)", { userId: user.id, ip: req.ip, level: "alert" });
  res.json({ ok: true, message: "Hesabın ve tüm verilerin silindi." });
});

authRouter.post("/logout-all", requireAuth, (req, res) => {
  sql.run("DELETE FROM sessions WHERE user_id = ?", req.user!.id);
  clearSessionCookie(res);
  logEvent("auth", "Tüm oturumlar kapatıldı", { userId: req.user!.id, ip: req.ip, level: "warn" });
  res.json({ ok: true });
});

authRouter.get("/me", (req, res) => {
  if (!req.user) {
    res.status(401).json({ error: "Oturum bulunamadı." });
    return;
  }
  res.json({ user: publicUser(req.user as unknown as UserRow) });
});

authRouter.get("/config", (_req, res) => {
  res.json({
    googleEnabled: config.google.enabled,
    smtpConfigured: config.smtp.enabled,
  });
});

authRouter.post("/verify-email", validate(schemas.verifyEmail), (req, res) => {
  const { token } = res.locals.data;
  const row = sql.get<{ id: string; user_id: string; expires_at: number; used_at: number | null }>(
    "SELECT id, user_id, expires_at, used_at FROM email_tokens WHERE token_hash = ? AND purpose = 'verify_email'",
    tokenHash(token),
  );
  if (!row || row.used_at || row.expires_at < Date.now()) {
    res.status(400).json({ error: "Doğrulama bağlantısı geçersiz veya süresi dolmuş." });
    return;
  }
  sql.run("UPDATE email_tokens SET used_at = ? WHERE id = ?", Date.now(), row.id);
  sql.run("UPDATE users SET email_verified = 1, updated_at = datetime('now') WHERE id = ?", row.user_id);
  logEvent("auth", "E-posta doğrulandı", { userId: row.user_id, ip: req.ip });
  res.json({ ok: true });
});

authRouter.post("/resend", requireAuth, async (req, res, next) => {
  try {
    if (req.user!.email_verified) {
      res.status(400).json({ error: "E-posta adresin zaten doğrulanmış." });
      return;
    }
    sql.run(
      "DELETE FROM email_tokens WHERE user_id = ? AND purpose = 'verify_email'",
      req.user!.id,
    );
    await issueVerificationEmail(req.user as unknown as UserRow);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

/* ---------------- Şifremi unuttum ---------------- */

/** Her zaman aynı yanıtı döner (hesap sayımı önlemi). */
authRouter.post("/forgot", validate(schemas.emailOnly), async (req, res, next) => {
  try {
    const { email } = res.locals.data;
    const user = findByEmail(email);
    if (user?.password_hash) {
      sql.run("DELETE FROM email_tokens WHERE user_id = ? AND purpose = 'password_reset'", user.id);
      const token = newToken();
      sql.run(
        "INSERT INTO email_tokens (id, user_id, purpose, token_hash, expires_at, created_at) VALUES (?, ?, 'password_reset', ?, ?, ?)",
        crypto.randomUUID(),
        user.id,
        tokenHash(token),
        Date.now() + 60 * 60 * 1000, // 1 saat
        Date.now(),
      );
      const link = `${config.appUrl}/#/reset?token=${encodeURIComponent(token)}`;
      await sendMail(
        email,
        "Quby.si — şifreni sıfırla",
        resetPasswordEmail(decryptField(user.name) ?? "", link),
      );
      logEvent("auth", "Sifre sifirlama istendi", { userId: user.id, ip: req.ip, level: "warn" });
    }
    res.json({ ok: true, message: "Şifre sıfırlama bağlantısı gönderildi (böyle bir hesap varsa)." });
  } catch (err) {
    next(err);
  }
});

authRouter.post("/reset", validate(schemas.passwordReset), (req, res) => {
  const { token, password } = res.locals.data;
  const row = sql.get<{ id: string; user_id: string; expires_at: number; used_at: number | null }>(
    "SELECT id, user_id, expires_at, used_at FROM email_tokens WHERE token_hash = ? AND purpose = 'password_reset'",
    tokenHash(token),
  );
  if (!row || row.used_at || row.expires_at < Date.now()) {
    res.status(400).json({ error: "Sıfırlama bağlantısı geçersiz veya süresi dolmuş." });
    return;
  }
  sql.run("UPDATE email_tokens SET used_at = ? WHERE id = ?", Date.now(), row.id);
  sql.run(
    "UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?",
    hashPassword(password),
    row.user_id,
  );
  // Şifre değişince tüm oturumlar düşsün.
  sql.run("DELETE FROM sessions WHERE user_id = ?", row.user_id);
  logEvent("auth", "Sifre sifirlandi (e-posta baglantisi)", { userId: row.user_id, ip: req.ip, level: "warn" });
  res.json({ ok: true, message: "Şifren güncellendi. Yeni şifrenle giriş yapabilirsin." });
});

authRouter.post("/password", requireAuth, validate(schemas.passwordChange), (req, res) => {
  const { current, next } = res.locals.data;
  const user = sql.get<{ password_hash: string | null }>(
    "SELECT password_hash FROM users WHERE id = ?",
    req.user!.id,
  );
  if (!user?.password_hash) {
    res.status(400).json({ error: "Bu hesap şifreyle giriş yapmıyor (Google hesabı)." });
    return;
  }
  if (!verifyPassword(current, user.password_hash)) {
    res.status(401).json({ error: "Mevcut şifre hatalı." });
    return;
  }
  sql.run(
    "UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?",
    hashPassword(next),
    req.user!.id,
  );
  sql.run("DELETE FROM sessions WHERE user_id = ?", req.user!.id);
  clearSessionCookie(res);
  logEvent("auth", "Şifre değiştirildi", { userId: req.user!.id, ip: req.ip, level: "warn" });
  res.json({ ok: true, message: "Şifre güncellendi. Yeniden giriş yap." });
});

/* ---------------- Google OAuth ---------------- */

authRouter.get("/google", (req, res) => {
  if (!config.google.enabled) {
    res.status(503).json({ error: "Google girişi yapılandırılmamış." });
    return;
  }
  const state = newToken();
  const nonce = newToken();
  res.setHeader(
    "Set-Cookie",
    `qd_oauth=${state}.${nonce}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${config.isProd ? "; Secure" : ""}`,
  );
  res.redirect(buildGoogleAuthUrl(state, nonce));
});

authRouter.get("/google/callback", async (req, res) => {
  const fail = (reason: string) =>
    res.redirect(`${config.appUrl}/#/login?error=${encodeURIComponent(reason)}`);
  try {
    if (!config.google.enabled) return fail("Google girişi yapılandırılmamış.");
    const { code, state } = req.query;
    const cookie = parseStateCookie(req.headers.cookie);
    if (typeof code !== "string" || typeof state !== "string" || !cookie || state !== cookie.state) {
      logEvent("auth", "Google callback state doğrulaması başarısız", {
        ip: req.ip,
        level: "warn",
      });
      return fail("Güvenlik doğrulaması başarısız (state).");
    }
    const profile = await exchangeGoogleCode(code);
    if (!profile.emailVerified) return fail("Google e-posta adresin doğrulanmamış.");

    let user = findByEmail(profile.email);
    if (!user) {
      const edu = isEduEmail(profile.email);
      const id = crypto.randomUUID();
      sql.run(
        `INSERT INTO users (id, email, email_hmac, name, google_id, email_verified, role, plan, plan_expires)
         VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)`,
        id,
        encryptField(profile.email),
        blindIndex(profile.email),
        encryptField(profile.name ?? profile.email.split("@")[0]),
        profile.sub,
        isConfiguredAdmin(profile.email) ? "admin" : "user",
        edu ? "pro" : "free",
        edu ? Date.now() + EDU_TRIAL_DAYS * 24 * 60 * 60 * 1000 : null,
      );
      seedStarterData(id);
      user = sql.get<UserRow>("SELECT * FROM users WHERE id = ?", id)!;
      logEvent("auth", "Google ile yeni kayıt", { userId: id, ip: req.ip, meta: { edu } });
    } else if (!user.google_id) {
      sql.run(
        "UPDATE users SET google_id = ?, email_verified = 1, updated_at = datetime('now') WHERE id = ?",
        profile.sub,
        user.id,
      );
      logEvent("auth", "Hesap Google ile birleştirildi", { userId: user.id, ip: req.ip });
    } else {
      sql.run("UPDATE users SET last_login_at = ? WHERE id = ?", Date.now(), user.id);
    }
    res.setHeader(
      "Set-Cookie",
      `qd_oauth=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${config.isProd ? "; Secure" : ""}`,
    );
    createSession(res, user.id);
    logEvent("auth", "Google ile giriş", { userId: user.id, ip: req.ip });
    res.redirect(`${config.appUrl}/#/dashboard`);
  } catch (err) {
    logEvent("auth", "Google girişinde hata", { ip: req.ip, level: "warn" });
    fail("Google girişi sırasında bir hata oluştu.");
  }
});

function parseStateCookie(header: string | undefined): { state: string } | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() !== "qd_oauth") continue;
    const value = decodeURIComponent(part.slice(eq + 1).trim());
    const dot = value.indexOf(".");
    if (dot === -1) return null;
    return { state: value.slice(0, dot) };
  }
  return null;
}
