import { cn } from "../../lib/utils";
import type { Priority } from "../../lib/types";

const PRIORITY_STYLES: Record<Priority, { label: string; dot: string }> = {
  yuksek: { label: "Yüksek", dot: "bg-coral" },
  orta: { label: "Orta", dot: "bg-accent-amber" },
  dusuk: { label: "Düşük", dot: "bg-ink-soft/50" },
};

export function PriorityIndicator({
  priority,
  showLabel = true,
  className,
}: {
  priority: Priority;
  showLabel?: boolean;
  className?: string;
}) {
  const style = PRIORITY_STYLES[priority];
  return (
    <span
      title={`Öncelik: ${style.label}`}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 text-[11px] text-ink-soft",
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} />
      {showLabel && style.label}
    </span>
  );
}
