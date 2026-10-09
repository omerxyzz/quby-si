import { cn, pad2, toMinutes } from "../../lib/utils";
import { hourLabel } from "../../lib/timeline";
import type { CalEvent } from "../../lib/types";
import { CalendarEvent, eventHeight } from "./CalendarEvent";

const GUTTER = 56;

/**
 * Vertical day timeline with hour guides and positioned event blocks.
 * `nowMinutes` renders a decorative current-time indicator.
 */
export function DayTimeline({
  events,
  startHour = 8,
  endHour = 18,
  hourHeight = 64,
  nowMinutes,
  className,
  onOpenEvent,
}: {
  events: CalEvent[];
  startHour?: number;
  endHour?: number;
  hourHeight?: number;
  /** minutes since midnight, e.g. 14 * 60 + 12 */
  nowMinutes?: number;
  className?: string;
  onOpenEvent?: (event: CalEvent) => void;
}) {
  const hours = Array.from(
    { length: endHour - startHour + 1 },
    (_, i) => startHour + i,
  );
  const totalHeight = (endHour - startHour) * hourHeight;

  return (
    <div className={cn("relative", className)}>
      {/* hour guides + gutter labels */}
      {hours.map((hour) => {
        const top = (hour - startHour) * hourHeight;
        const isLast = hour === hours[hours.length - 1];
        return (
          <div key={hour}>
            <span
              className="absolute z-0 -translate-y-2 text-[11px] tabular-nums text-ink-soft/90"
              style={{ top, left: 0, width: GUTTER - 10 }}
            >
              {hourLabel(hour)}
            </span>
            <div
              className={cn(
                "absolute left-0 right-0 border-t",
                isLast ? "border-line" : "border-line/70",
              )}
              style={{ top }}
            />
          </div>
        );
      })}

      {/* events */}
      <div
        className="absolute inset-y-0 right-0"
        style={{ left: GUTTER }}
      >
        {events.map((event) => {
          const top =
            ((toMinutes(event.start) / 60 - startHour) * hourHeight);
          const height = eventHeight(event, hourHeight);
          return (
            <CalendarEvent
              key={event.id}
              event={event}
              compact={height < 40}
              className="absolute inset-x-1"
              style={{ top, height }}
              onClick={onOpenEvent ? () => onOpenEvent(event) : undefined}
            />
          );
        })}
      </div>

      {/* decorative current-time indicator */}
      {typeof nowMinutes === "number" &&
        nowMinutes >= startHour * 60 &&
        nowMinutes <= endHour * 60 && (
          <div
            className="pointer-events-none absolute left-0 right-0 z-10"
            style={{ top: ((nowMinutes / 60 - startHour) * hourHeight) }}
          >
            <div className="h-[2px] rounded-full bg-brand/90" />
            <span className="absolute -top-2 left-0 rounded-full bg-brand px-1 py-[1px] text-[9px] font-semibold tabular-nums text-white">
              {pad2(Math.floor(nowMinutes / 60))}:{pad2(nowMinutes % 60)}
            </span>
          </div>
        )}

      <div style={{ height: totalHeight }} />
    </div>
  );
}
