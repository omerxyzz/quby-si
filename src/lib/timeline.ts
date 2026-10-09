import { toMinutes } from "./utils";

/**
 * Zaman çizelgesi için saat aralığı hesaplar.
 * Temel aralık 07:00–24:00'dir (son etiket 00:00); etkinlikler daha erken
 * başlarsa aralık ona göre yukarı genişler.
 */
export function timelineRange(
  events: { start: string; end: string }[],
  baseStart = 7,
  baseEnd = 24,
): { startHour: number; endHour: number } {
  let startHour = baseStart;
  let endHour = baseEnd;
  for (const e of events) {
    const s = Math.floor(toMinutes(e.start) / 60);
    const en = Math.ceil((toMinutes(e.end) + 1) / 60);
    if (s < startHour) startHour = Math.max(0, s);
    if (en > endHour) endHour = Math.min(24, en);
  }
  return { startHour, endHour };
}

/** Çizelgedeki saat etiketi (24 → 00:00). */
export function hourLabel(hour: number): string {
  const h = hour === 24 ? 0 : hour;
  return `${String(h).padStart(2, "0")}:00`;
}
