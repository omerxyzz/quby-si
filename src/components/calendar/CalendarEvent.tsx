import { cn, toMinutes } from "../../lib/utils";
import { CATEGORIES } from "../../data/categories";
import type { CalEvent } from "../../lib/types";

/** A single event block. Positioning (top/height) is owned by the parent grid. */
export function CalendarEvent({
  event,
  compact = false,
  className,
  style,
  onClick,
}: {
  event: CalEvent;
  compact?: boolean;
  className?: string;
  style?: React.CSSProperties;
  onClick?: () => void;
}) {
  const cat = CATEGORIES[event.category];
  return (
    <button
      type="button"
      title={`${event.start} – ${event.end} · ${event.title}`}
      style={style}
      onClick={
        onClick
          ? (e) => {
              e.stopPropagation();
              onClick();
            }
          : undefined
      }
      className={cn(
        "cursor-pointer overflow-hidden rounded-lg border-l-[3px] px-2 py-1 text-left transition-shadow hover:shadow-soft",
        cat.event,
        className,
      )}
    >
      <p className="truncate text-xs font-medium leading-4 text-ink">{event.title}</p>
      {!compact && (
        <p className="truncate text-[10.5px] leading-4 text-ink-soft tabular-nums">
          {event.start} – {event.end}
        </p>
      )}
    </button>
  );
}

/** Height in px for a block spanning start→end at the given hour height. */
export function eventHeight(event: CalEvent, hourHeight: number): number {
  return Math.max(
    22,
    ((toMinutes(event.end) - toMinutes(event.start)) / 60) * hourHeight,
  );
}
