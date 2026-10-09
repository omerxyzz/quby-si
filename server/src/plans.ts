import type { Request, Response, NextFunction } from "express";
import { sql } from "./db.js";
import { logEvent } from "./logs.js";

export type Plan = "free" | "pro" | "max";

export const PLAN_LABELS: Record<Plan, string> = {
  free: "Bedava",
  pro: "Pro",
  max: "Max",
};

/** Kaynak limitleri (sunucu tarafında uygulanır). */
export const PLAN_LIMITS: Record<Plan, Record<string, number>> = {
  free: { tasks: 100, notes: 20, events: 200, subjects: 3, habits: 5, inbox: 25, uploads: 10 },
  pro: { tasks: 50000, notes: 5000, events: 10000, subjects: 20, habits: 25, inbox: 1000, uploads: 500 },
  max: {
    tasks: 1_000_000,
    notes: 1_000_000,
    events: 1_000_000,
    subjects: 1_000_000,
    habits: 1_000_000,
    inbox: 1_000_000,
    uploads: 1_000_000,
  },
};

export function effectivePlan(user: { plan: string; plan_expires: number | null }): Plan {
  if (user.plan === "max") return "max";
  if (user.plan === "pro") {
    if (!user.plan_expires || user.plan_expires > Date.now()) return "pro";
    return "free"; // süre dolan edu denemesi
  }
  return "free";
}

const COUNT_SQL: Record<string, string> = {
  tasks: "SELECT COUNT(*) AS c FROM tasks WHERE user_id = ?",
  notes: "SELECT COUNT(*) AS c FROM notes WHERE user_id = ?",
  events: "SELECT COUNT(*) AS c FROM events WHERE user_id = ?",
  subjects: "SELECT COUNT(*) AS c FROM subjects WHERE user_id = ?",
  habits: "SELECT COUNT(*) AS c FROM habits WHERE user_id = ?",
  inbox: "SELECT COUNT(*) AS c FROM inbox_items WHERE user_id = ?",
  uploads: "SELECT COUNT(*) AS c FROM attachments WHERE user_id = ?",
};

/** Kaynak oluşturulmadan önce plan limitini doğrular. */
export function enforceLimit(resource: keyof typeof COUNT_SQL) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = req.user as unknown as
      | { id: string; plan: string; plan_expires: number | null }
      | undefined;
    if (!user) return next();
    const plan = effectivePlan(user);
    const limit = PLAN_LIMITS[plan][resource];
    const row = sql.get<{ c: number }>(COUNT_SQL[resource], user.id);
    if ((row?.c ?? 0) >= limit) {
      logEvent("plan_limit", `${resource} limiti aşıldı`, {
        userId: user.id,
        ip: req.ip,
        level: "warn",
        meta: { plan, resource, limit },
      });
      res.status(403).json({
        error: `Bu işlem için plan limitine ulaştın (${PLAN_LABELS[plan]} planı: en fazla ${limit}). Pro'ya geçerek devam edebilirsin.`,
        code: "plan_limit",
        resource,
        limit,
      });
      return;
    }
    next();
  };
}

/** Öğrenci e-postası mı? (.edu, .edu.tr, .edu.xx ...) */
const EDU_SUFFIXES = [".edu", ".edu.tr", ".edu.az", ".edu.gr", ".edu.au", ".edu.sg", ".edu.hk", ".edu.tw", ".edu.cn", ".edu.jp", ".edu.kr", ".edu.in"];

export function isEduEmail(email: string): boolean {
  const domain = (email.split("@")[1] ?? "").toLowerCase();
  if (!domain) return false;
  // "edu.xyz" gibi satın alınabilir iki etiketli alan adlarını kabul etme;
  // yalnızca gerçek kayıt uzantıları (.edu, .edu.tr, ...) geçerli.
  return EDU_SUFFIXES.some((suffix) => domain.endsWith(suffix));
}

export const EDU_TRIAL_DAYS = 90;


/* ---------------- AI kredileri (haftalık) ---------------- */

import { AI_WEEKLY_CREDITS } from "./ai.js";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Krediyi tembel yeniler: hafta dolmuşsa planına göre haftalık kredi atanır.
 * Eski aylık kayıtlardan gelen uzak yenileme tarihleri de en fazla 7 güne indirilir.
 * Kalan krediyi döndürür.
 */
export function ensureAiCredits(user: { id: string; plan: string; plan_expires?: number | null; ai_credits: number | null; ai_credits_reset_at: number | null }): number {
  const plan = effectivePlan(user as { plan: string; plan_expires: number | null });
  const grant = AI_WEEKLY_CREDITS[plan] ?? AI_WEEKLY_CREDITS.free;
  const now = Date.now();
  if (
    user.ai_credits === null ||
    user.ai_credits_reset_at === null ||
    user.ai_credits_reset_at <= now || // hafta doldu → yenile
    user.ai_credits_reset_at > now + WEEK_MS // eski aylık tarih → haftalığa geçir
  ) {
    sql.run("UPDATE users SET ai_credits = ?, ai_credits_reset_at = ? WHERE id = ?", grant, now + WEEK_MS, user.id);
    return grant;
  }
  return user.ai_credits;
}

/** Başarıyla harcanınca çağrılır; yeni bakiyeyi döndürür. */
export function spendAiCredits(userId: string, current: number, amount: number): number {
  const remaining = Math.max(0, current - amount);
  sql.run("UPDATE users SET ai_credits = ? WHERE id = ?", remaining, userId);
  return remaining;
}

/* ---------------- Sesli planlama (günlük kota) ---------------- */

/** Planlara göre günlük sesli planlama hakkı */
export const VOICE_DAILY_LIMITS: Record<Plan, number> = {
  free: 3,
  pro: 6,
  max: 16,
};

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export interface VoiceQuota {
  used: number;
  limit: number;
  remaining: number;
}

/** Günün kotasını okur (gün değişmişse sayacı sıfırlar). */
export function voiceQuota(user: { id: string; plan: string; plan_expires?: number | null; voice_plans_date?: string | null; voice_plans_used?: number | null }): VoiceQuota {
  const limit = VOICE_DAILY_LIMITS[effectivePlan(user as { plan: string; plan_expires: number | null })];
  const today = todayKey();
  const used = user.voice_plans_date === today ? (user.voice_plans_used ?? 0) : 0;
  if (user.voice_plans_date !== today) {
    sql.run("UPDATE users SET voice_plans_date = ?, voice_plans_used = 0 WHERE id = ?", today, user.id);
  }
  return { used, limit, remaining: Math.max(0, limit - used) };
}

/** Başarılı bir sesli planlamadan sonra çağrılır. */
export function spendVoiceQuota(userId: string, quota: VoiceQuota): VoiceQuota {
  sql.run("UPDATE users SET voice_plans_used = ? WHERE id = ?", quota.used + 1, userId);
  return { used: quota.used + 1, limit: quota.limit, remaining: Math.max(0, quota.limit - quota.used - 1) };
}

/* ---------------- Çalışma kartları (günlük kota) ---------------- */

/** Planlara göre günlük üretilebilecek kart sayısı (max = sınırsız) */
export const CARDS_DAILY_LIMITS: Record<Plan, number> = {
  free: 20,
  pro: 60,
  max: 1_000_000,
};

/** Günün kart kotasını okur (gün değişmişse sayacı sıfırlar). */
export function cardQuota(user: { id: string; plan: string; plan_expires?: number | null; cards_date?: string | null; cards_used?: number | null }): VoiceQuota {
  const limit = CARDS_DAILY_LIMITS[effectivePlan(user as { plan: string; plan_expires: number | null })];
  const today = todayKey();
  const used = user.cards_date === today ? (user.cards_used ?? 0) : 0;
  if (user.cards_date !== today) {
    sql.run("UPDATE users SET cards_date = ?, cards_used = 0 WHERE id = ?", today, user.id);
  }
  return { used, limit, remaining: Math.max(0, limit - used) };
}

/** Başarılı kart üretiminden sonra çağrılır (n = üretilen kart sayısı). */
export function spendCards(userId: string, quota: VoiceQuota, n: number): VoiceQuota {
  const used = quota.used + n;
  sql.run("UPDATE users SET cards_used = ? WHERE id = ?", used, userId);
  return { used, limit: quota.limit, remaining: Math.max(0, quota.limit - used) };
}