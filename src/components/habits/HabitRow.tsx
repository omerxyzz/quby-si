import {
  BookOpen,
  CalendarCheck,
  Check,
  Droplets,
  Flame,
  Footprints,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";
import { cn } from "../../lib/utils";
import type { Habit } from "../../lib/types";
import { WEEKDAYS_SHORT } from "../../lib/date";
import { TONE_CHIP } from "../ui/tone";

const TONE_FILL = {
  brand: "bg-brand",
  blue: "bg-accent-blue",
  success: "bg-success",
  yellow: "bg-accent-amber",
  coral: "bg-coral",
} as const;

const HABIT_ICONS: Record<string, LucideIcon> = {
  book: BookOpen,
  plan: CalendarCheck,
  su: Droplets,
  tekrar: RotateCcw,
  yuruyus: Footprints,
  check: Check,
};

export function HabitRow({
  habit,
  weekDates,
  today,
  onToggleDay,
}: {
  habit: Habit;
  /** Pzt→Paz ISO tarihleri */
  weekDates: string[];
  today: string;
  onToggleDay: (date: string) => void;
}) {
  const done = new Set(habit.days);
  const Icon = HABIT_ICONS[habit.icon] ?? Check;

  return (
    <div className="flex flex-col gap-3 rounded-xl px-3 py-4 transition-colors hover:bg-surface-2/60 sm:flex-row sm:items-center sm:gap-6">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span
          className={cn(
            "grid h-9 w-9 shrink-0 place-items-center rounded-[10px]",
            TONE_CHIP[habit.color],
          )}
        >
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-ink">{habit.title}</p>
          <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-ink-soft">
            <Flame className="h-3 w-3 text-accent-amber" />
            {habit.streak} günlük seri
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        {weekDates.map((date, index) => {
          const isDone = done.has(date);
          const isFuture = date > today;
          const isToday = date === today;
          return (
            <button
              key={date}
              type="button"
              disabled={isFuture}
              title={`${WEEKDAYS_SHORT[index]} — ${isDone ? "tamamlandı" : isFuture ? "gelecek" : "işaretlemek için tıkla"}`}
              onClick={() => onToggleDay(date)}
              className={cn(
                "grid h-8 w-9 place-items-center rounded-[10px] transition-all sm:w-8",
                isDone
                  ? cn(TONE_FILL[habit.color], "text-white", isToday && "ring-2 ring-brand/50 ring-offset-1 ring-offset-surface")
                  : isFuture
                    ? "bg-surface-2/70"
                    : cn(
                        "border border-dashed border-ink-soft/50",
                        isToday && "border-brand/70 bg-brand-soft/40",
                      ),
              )}
            >
              {isDone ? (
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              ) : isToday ? (
                <span className="h-1.5 w-1.5 rounded-full bg-brand/70" />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
