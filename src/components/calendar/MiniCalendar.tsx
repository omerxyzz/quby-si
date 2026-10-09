import { cn } from "../../lib/utils";
import { toISO } from "../../lib/date";
import { isSameDay, monthMatrix, MONTHS, WEEKDAYS_SHORT } from "../../lib/date";
import type { CalEvent } from "../../lib/types";
import { isoToday } from "../../lib/today";

const MINI_HEADERS = ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pa"];

export function MiniCalendar({
  year,
  month,
  events,
  selected,
  onSelectDay,
}: {
  year: number;
  month: number;
  events: CalEvent[];
  selected: Date;
  onSelectDay: (date: Date) => void;
}) {
  const weeks = monthMatrix(year, month);
  const eventDates = new Set(events.map((e) => e.date));

  return (
    <div>
      <div className="mb-2 flex items-center justify-between px-1">
        <p className="text-[13px] font-semibold text-ink">
          {MONTHS[month]} {year}
        </p>
      </div>

      <div className="grid grid-cols-7">
        {MINI_HEADERS.map((label) => (
          <span
            key={label}
            className="pb-1 text-center text-[10px] font-medium text-ink-soft"
          >
            {label}
          </span>
        ))}

        {weeks.flat().map((day) => {
          const iso = toISO(day);
          const outOfMonth = day.getMonth() !== month;
          const isSelected = isSameDay(day, selected);
          const isToday = iso === isoToday();
          const hasEvents = eventDates.has(iso);

          return (
            <button
              key={iso}
              type="button"
              onClick={() => onSelectDay(day)}
              className="flex h-8 flex-col items-center justify-center"
              title={`${day.getDate()} ${MONTHS[day.getMonth()]}`}
            >
              <span
                className={cn(
                  "grid h-6 w-6 place-items-center rounded-full text-[11.5px] leading-none tabular-nums transition-colors",
                  outOfMonth && "text-ink-soft/40",
                  !isSelected && !outOfMonth && "text-ink hover:bg-surface-2",
                  isToday && !isSelected && "font-bold text-brand-ink",
                  isSelected && "bg-brand font-semibold text-white shadow-card",
                )}
              >
                {day.getDate()}
              </span>
              <span
                className={cn(
                  "h-1 w-1 rounded-full",
                  hasEvents
                    ? outOfMonth
                      ? "bg-ink-soft/30"
                      : "bg-brand/70"
                    : "bg-transparent",
                )}
              />
            </button>
          );
        })}
      </div>

      <p className="mt-1 px-1 text-[10.5px] text-ink-soft">
        {WEEKDAYS_SHORT[(selected.getDay() + 6) % 7]} günü seçili
      </p>
    </div>
  );
}
