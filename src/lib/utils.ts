export type ClassValue = string | false | null | undefined;

export function cn(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(" ");
}

/** "09:30" -> 570 */
export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Shared input styling so every field feels identical. */
export const inputStyles =
  "h-10 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-ink outline-none transition placeholder:text-ink-soft/70 focus:border-brand/60 focus:ring-4 focus:ring-brand/10";
