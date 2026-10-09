import type { NextFunction, Request, Response } from "express";
import { config } from "../config.js";
import { sql } from "../db.js";
import { newToken, tokenHash } from "./crypto.js";

export interface SessionUser {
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

declare module "express-serve-static-core" {
  interface Request {
    user?: SessionUser;
  }
}

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    out[part.slice(0, eq).trim()] = decodeURIComponent(part.slice(eq + 1).trim());
  }
  return out;
}

export function setSessionCookie(res: Response, token: string) {
  res.setHeader(
    "Set-Cookie",
    `${config.session.cookieName}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${Math.floor(
      config.session.ttlMs / 1000,
    )}${config.isProd ? "; Secure" : ""}`,
  );
}

export function clearSessionCookie(res: Response) {
  res.setHeader(
    "Set-Cookie",
    `${config.session.cookieName}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${config.isProd ? "; Secure" : ""}`,
  );
}

export function createSession(res: Response, userId: string): string {
  const token = newToken();
  const id = crypto.randomUUID();
  sql.run(
    "INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
    id,
    userId,
    tokenHash(token),
    Date.now() + config.session.ttlMs,
    Date.now(),
  );
  setSessionCookie(res, token);
  return token;
}

export function destroySession(req: Request, res: Response) {
  const bearer = (req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
  const token = bearer || parseCookies(req.headers.cookie)[config.session.cookieName];
  if (token) {
    sql.run("DELETE FROM sessions WHERE token_hash = ?", tokenHash(token));
  }
  clearSessionCookie(res);
}

/** Cookie VEYA Authorization: Bearer başlığındaki oturumu doğrular (mobil uygulama için). */
export function attachUser(req: Request, _res: Response, next: NextFunction) {
  const bearer = (req.headers.authorization ?? "").replace(/^Bearer\s+/i, "");
  const token = bearer || parseCookies(req.headers.cookie)[config.session.cookieName];
  if (!token) return next();
  const row = sql.get<{ user_id: string }>(
    `SELECT s.user_id FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
    tokenHash(token),
    Date.now(),
  );
  if (!row) return next();
  const user = sql.get<SessionUser>(
    "SELECT id, email, name, email_verified, google_id, password_hash, prefs, daily_goal, role, plan, plan_expires FROM users WHERE id = ?",
    row.user_id,
  );
  if (user) req.user = user;
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: "Oturum bulunamadı. Lütfen giriş yap." });
    return;
  }
  next();
}
