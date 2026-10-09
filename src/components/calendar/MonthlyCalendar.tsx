import { cn } from "../../lib/utils";
import { toISO } from "../../lib/date";
import { monthMatrix, WEEKDAYS_SHORT, isSameDay } from "../../lib/date";
import { CATEGORIES } from "../../data/categories";
import type { CalEvent } from "../../lib/types";
import { isoToday } from "../../lib/today";

export function MonthlyCalendar({
  year,
  month,
  events,
  selected,
  onSelectDay,
  className,
  onOpenEvent,
  onCreateAt,
}: {
  year: number;
  month: number;
  events: CalEvent[];
  selected: Date;
  onSelectDay: (date: Date) => void;
  className?: string;
  onOpenEvent?: (event: CalEvent) => void;
  onCreateAt?: (dayIso: string) => void;
}) {
  const weeks = monthMatrix(year, month);

  return (
    <div className={cn("min-w-0", className)}>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-2xl border border-line bg-line">
        {WEEKDAYS_SHORT.map((label) => (
          <div
            key={label}
            className="bg-surface-2 py-2 text-center text-[11px] font-semibold uppercase tracking-wide text-ink-soft"
          >
            {label}
          </div>
        ))}

        {weeks.flat().map((day) => {
          const iso = toISO(day);
          const dayEvents = events.filter((e) => e.date === iso);
          const outOfMonth = day.getMonth() !== month;
          const isSelected = isSameDay(day, selected);
          const isToday = iso === isoToday();
          const shown = dayEvents.slice(0, 2);
          const more = dayEvents.length - shown.length;

          return (
            <div
              key={iso}
              role="button"
              tabIndex={0}
              onClick={() => onSelectDay(day)}
              onDoubleClick={() => onCreateAt?.(iso)}
              onKeyDown={(e) => e.key === "Enter" && onSelectDay(day)}
              className={cn(
                "flex min-h-[104px] cursor-pointer flex-col items-stretch p-1.5 text-left transition-colors sm:min-h-[118px]",
                outOfMonth ? "bg-surface/50" : "bg-surface hover:bg-brand-soft/30",
                isSelected && "bg-brand-soft/60 ring-1 ring-inset ring-brand/40",
              )}
            >
              <span
                className={cn(
                  "grid h-6 w-6 place-items-center self-start rounded-full text-xs font-medium tabular-nums",
                  outOfMonth ? "text-ink-soft/50" : "text-ink",
                  isToday && "bg-brand font-semibold text-white",
                )}
              >
                {day.getDate()}
              </span>

              <span className="mt-1 hidden min-h-0 flex-1 flex-col gap-1 sm:flex">
                {shown.map((event) => (
                  <button
                    key={event.id}
                    type="button"
                    title={`${event.start} – ${event.end} · ${event.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenEvent?.(event);
                    }}
                    className={cn(
                      "flex items-center gap-1 rounded-md px-1.5 py-[3px] text-left text-[10.5px] font-medium",
                      CATEGORIES[event.category].chip,
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 shrink-0 rounded-full",
                        CATEGORIES[event.category].dot,
                      )}
                    />
                    <span className="truncate">{event.title}</span>
                  </button>
                ))}
                {more > 0 && (
                  <span className="pl-1 text-[10.5px] font-medium text-ink-soft">
                    +{more} etkinlik
                  </span>
                )}
              </span>

              <span className="mt-auto flex min-h-0 flex-wrap gap-1 px-0.5 sm:hidden">
                {dayEvents.slice(0, 3).map((event) => (
                  <span
                    key={event.id}
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      CATEGORIES[event.category].dot,
                    )}
                  />
                ))}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
