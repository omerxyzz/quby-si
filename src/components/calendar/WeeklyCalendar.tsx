import { cn, toMinutes } from "../../lib/utils";
import { timelineRange, hourLabel } from "../../lib/timeline";
import { toISO, isSameDay, startOfWeek, addDays, formatDayMonth, WEEKDAYS_SHORT } from "../../lib/date";

import type { CalEvent } from "../../lib/types";
import { isoToday } from "../../lib/today";
import { CalendarEvent, eventHeight } from "./CalendarEvent";

const HOUR_HEIGHT = 60;

export function WeeklyCalendar({
  cursor,
  events,
  selected,
  onSelectDay,
  nowMinutes,
  className,
  onOpenEvent,
  onCreateAt,
}: {
  cursor: Date;
  events: CalEvent[];
  selected: Date;
  onSelectDay: (date: Date) => void;
  /** decorative current time, minutes since midnight */
  nowMinutes?: number;
  className?: string;
  onOpenEvent?: (event: CalEvent) => void;
  onCreateAt?: (dayIso: string, hour: number) => void;
}) {
  const weekStart = startOfWeek(cursor);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  // Temel 07:00–24:00 (son etiket 00:00); erken etkinlikte başlangıç yukarı genişler.
  const { startHour: START_HOUR, endHour: END_HOUR } = timelineRange(events, 7, 24);
  const hours = Array.from(
    { length: END_HOUR - START_HOUR + 1 },
    (_, i) => START_HOUR + i,
  );
  const totalHeight = (END_HOUR - START_HOUR) * HOUR_HEIGHT;

  return (
    <div className={cn("min-w-0", className)}>
      <div className="grid grid-cols-[52px_repeat(7,minmax(0,1fr))] rounded-t-2xl border-b border-line bg-surface-2/60">
        <div />
        {days.map((day) => {
          const isSelected = isSameDay(day, selected);
          const isToday = toISO(day) === isoToday();
          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => onSelectDay(day)}
              className={cn(
                "flex flex-col items-center gap-0.5 border-l border-line/60 py-2.5 transition-colors",
                isToday && "bg-brand-soft/40",
              )}
            >
              <span
                className={cn(
                  "text-[11px] font-medium uppercase tracking-wide",
                  isSelected ? "text-brand-ink" : "text-ink-soft",
                )}
              >
                {WEEKDAYS_SHORT[(day.getDay() + 6) % 7]}
              </span>
              <span
                className={cn(
                  "grid h-7 w-7 place-items-center rounded-full text-[13px] font-semibold tabular-nums",
                  isSelected
                    ? "bg-brand text-white shadow-card"
                    : isToday
                      ? "bg-brand-soft text-brand-ink"
                      : "text-ink",
                )}
              >
                {day.getDate()}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-[52px_repeat(7,minmax(0,1fr))] rounded-b-2xl border border-t-0 border-line bg-surface">
        {/* time gutter */}
        <div className="relative">
          {hours.map((hour) => (
            <span
              key={hour}
              className="absolute left-0 -translate-y-2 pr-2 text-right text-[11px] tabular-nums text-ink-soft/90"
              style={{
                top: (hour - START_HOUR) * HOUR_HEIGHT,
                width: 52,
              }}
            >
              {hourLabel(hour)}
            </span>
          ))}
          <div style={{ height: totalHeight }} />
        </div>

        {days.map((day) => {
          const iso = toISO(day);
          const dayEvents = events.filter((e) => e.date === iso);
          const isToday = iso === isoToday();
          const isWeekend = day.getDay() === 0 || day.getDay() === 6;
          return (
            <div
              key={iso}
              className={cn(
                "relative border-l border-line/60",
                isWeekend && "bg-surface-2/40",
                onCreateAt && "cursor-copy",
              )}
              style={{ height: totalHeight }}
              onClick={(event) => {
                if (!onCreateAt) return;
                const target = event.target as HTMLElement;
                if (target.tagName === "BUTTON") return;
                const rect = target.closest("div")!.getBoundingClientRect();
                const y = event.clientY - rect.top;
                const hour = Math.max(
                  START_HOUR,
                  Math.min(END_HOUR - 1, START_HOUR + Math.floor(y / HOUR_HEIGHT)),
                );
                onCreateAt(iso, hour);
              }}
            >
              {hours.map((hour) => (
                <div
                  key={hour}
                  className="absolute left-0 right-0 border-t border-line/60"
                  style={{ top: (hour - START_HOUR) * HOUR_HEIGHT }}
                />
              ))}

              {dayEvents.map((event) => {
                const top =
                  (toMinutes(event.start) / 60 - START_HOUR) * HOUR_HEIGHT;
                const height = eventHeight(event, HOUR_HEIGHT);
                return (
                  <CalendarEvent
                    key={event.id}
                    event={event}
                    compact={height < 40}
                    className="absolute inset-x-0.5"
                    style={{ top, height }}
                    onClick={onOpenEvent ? () => onOpenEvent(event) : undefined}
                  />
                );
              })}

              {isToday && typeof nowMinutes === "number" && (
                <div
                  className="pointer-events-none absolute left-0 right-0 z-10"
                  style={{ top: (nowMinutes / 60 - START_HOUR) * HOUR_HEIGHT }}
                >
                  <div className="h-[2px] rounded-full bg-brand/90" />
                  <span className="absolute -top-[7px] left-0 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-surface bg-brand" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <p className="mt-2 px-1 text-[11px] text-ink-soft">
        Hafta: {formatDayMonth(days[0])} – {formatDayMonth(days[6])}
      </p>
    </div>
  );
}
