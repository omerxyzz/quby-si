import type { NextFunction, Request, Response } from "express";
import { z } from "zod";

export const CATEGORIES = ["universite", "kisisel", "is", "projeler"] as const;
export const PRIORITIES = ["yuksek", "orta", "dusuk"] as const;
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const isoDate = z
  .string()
  .regex(DATE_RE, "Geçersiz tarih (YYYY-MM-DD)")
  .refine((value) => {
    // Gerçek takvim geçerliliği: 2026-13-99 gibi imkânsız tarihleri reddet.
    const [y, m, d] = value.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return (
      dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
    );
  }, "Geçersiz tarih (gerçek bir takvim günü olmalı)");
const hhmm = z.string().regex(TIME_RE, "Geçersiz saat (HH:MM)");

export const schemas = {
  register: z.object({
    name: z.string().trim().min(2, "Ad en az 2 karakter").max(60),
    email: z.string().trim().toLowerCase().email("Geçerli bir e-posta gir").max(190),
    password: z
      .string()
      .min(8, "Şifre en az 8 karakter olmalı")
      .max(200, "Şifre çok uzun")
      .refine((v) => /[a-zçğıöşü]/.test(v) && /\d/.test(v), "Şifre en az bir harf ve bir rakam içermeli"),
  }),
  login: z.object({
    email: z.string().trim().toLowerCase().email("Geçerli bir e-posta gir").max(190),
    password: z.string().min(1, "Şifre gerekli").max(200),
  }),
  emailOnly: z.object({
    email: z.string().trim().toLowerCase().email("Geçerli bir e-posta gir").max(190),
  }),
  verifyEmail: z.object({ token: z.string().min(10).max(200) }),
  passwordReset: z.object({
    token: z.string().min(10).max(200),
    password: z
      .string()
      .min(8, "Şifre en az 8 karakter olmalı")
      .max(200, "Şifre çok uzun")
      .refine((v) => /[a-zçğıöşü]/.test(v) && /\d/.test(v), "Şifre en az bir harf ve bir rakam içermeli"),
  }),
  passwordChange: z.object({
    current: z.string().min(1).max(200),
    next: z
      .string()
      .min(8, "Yeni şifre en az 8 karakter olmalı")
      .max(200)
      .refine((v) => /[a-zçğıöşü]/.test(v) && /\d/.test(v), "Şifre en az bir harf ve bir rakam içermeli"),
  }),
  taskCreate: z.object({
    title: z.string().trim().min(1, "Görev adı gerekli").max(180),
    notes: z.string().max(4000).nullable().optional(),
    category: z.enum(CATEGORIES).default("kisisel"),
    priority: z.enum(PRIORITIES).default("orta"),
    dueDate: isoDate.nullable().optional(),
    dueTime: hhmm.nullable().optional(),
  }),
  taskUpdate: z.object({
    title: z.string().trim().min(1).max(180).optional(),
    notes: z.string().max(4000).nullable().optional(),
    category: z.enum(CATEGORIES).optional(),
    priority: z.enum(PRIORITIES).optional(),
    dueDate: isoDate.nullable().optional(),
    dueTime: hhmm.nullable().optional(),
    completed: z.boolean().optional(),
  }),
  subtaskCreate: z.object({
    title: z.string().trim().min(1, "Alt görev adı gerekli").max(180),
  }),
  eventCreate: z.object({
    title: z.string().trim().min(1, "Etkinlik adı gerekli").max(180),
    date: isoDate,
    start: hhmm,
    end: hhmm,
    category: z.enum(CATEGORIES).default("kisisel"),
  }),
  eventUpdate: z.object({
    title: z.string().trim().min(1).max(180).optional(),
    date: isoDate.optional(),
    start: hhmm.optional(),
    end: hhmm.optional(),
    category: z.enum(CATEGORIES).optional(),
  }),
  noteCreate: z.object({
    title: z.string().trim().min(1, "Not başlığı gerekli").max(150),
    content: z.string().max(20000).default(""),
    category: z.enum(CATEGORIES).nullable().optional(),
  }),
  noteUpdate: z.object({
    title: z.string().trim().min(1).max(150).optional(),
    content: z.string().max(20000).optional(),
    category: z.enum(CATEGORIES).nullable().optional(),
  }),
  inboxCreate: z.object({
    content: z.string().trim().min(1, "İçerik gerekli").max(1000),
    source: z.enum(["yazili", "foto", "fikir"]).default("yazili"),
  }),
  inboxUpdate: z.object({
    content: z.string().trim().min(1).max(1000).optional(),
  }),
  inboxConvert: z.object({
    category: z.enum(CATEGORIES).default("kisisel"),
    dueDate: isoDate.nullable().optional(),
  }),
  habitCreate: z.object({
    title: z.string().trim().min(1, "Alışkanlık adı gerekli").max(150),
    icon: z.enum(["book", "plan", "su", "tekrar", "yuruyus", "check"]).default("check"),
    color: z.enum(["brand", "blue", "success", "yellow", "coral"]).default("brand"),
  }),
  habitUpdate: z.object({
    title: z.string().trim().min(1).max(150).optional(),
    icon: z.enum(["book", "plan", "su", "tekrar", "yuruyus", "check"]).optional(),
    color: z.enum(["brand", "blue", "success", "yellow", "coral"]).optional(),
  }),
  habitToggle: z.object({ date: isoDate }),
  subjectCreate: z.object({
    name: z.string().trim().min(1, "Ders adı gerekli").max(80),
    weeklyGoalMin: z.number().int().min(15).max(3000).default(120),
    block: z
      .object({ weekday: z.number().int().min(0).max(6), start: hhmm, end: hhmm })
      .nullable()
      .optional(),
  }),
  subjectUpdate: z.object({
    name: z.string().trim().min(1).max(80).optional(),
    weeklyGoalMin: z.number().int().min(15).max(3000).optional(),
  }),
  sessionCreate: z.object({
    subjectId: z.string().min(1),
    date: isoDate,
    minutes: z.number().int().min(1).max(600),
  }),
  examCreate: z.object({
    title: z.string().trim().min(1, "Sınav adı gerekli").max(150),
    examDate: isoDate,
  }),
  profileUpdate: z.object({
    name: z.string().trim().min(2, "Ad en az 2 karakter").max(60),
  }),
  prefsUpdate: z.object({
    theme: z.enum(["acik", "koyu", "sistem"]).optional(),
    firstDay: z.enum(["pzt", "paz"]).optional(),
    time24: z.boolean().optional(),
    weekendHighlight: z.boolean().optional(),
    dailyGoal: z.number().int().min(1).max(20).optional(),
  }),
};

/** Gövdeyi şemayla doğrular; hata varsa 400 + Türkçe mesaj döner. */
export function validate<T extends z.ZodTypeAny>(schema: T) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const issue = result.error.issues[0];
      res.status(400).json({
        error: issue ? `${issue.path.join(".") || "girdi"}: ${issue.message}` : "Geçersiz istek",
      });
      return;
    }
    res.locals.data = result.data;
    next();
  };
}
