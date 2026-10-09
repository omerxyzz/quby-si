import { toISO } from "./date";

/** Yerel saat diliminde bugünün ISO tarihi (YYYY-MM-DD). */
export function isoToday(): string {
  return toISO(new Date());
}

export function isoAddDays(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return toISO(d);
}
