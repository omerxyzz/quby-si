import type { LucideIcon } from "lucide-react";
import { cn } from "../../lib/utils";
import { TONE_BAR, TONE_CHIP, type Tone } from "./tone";
import { ProgressBar } from "./ProgressBar";

export function MetricCard({
  icon: Icon,
  tone,
  label,
  value,
  support,
  progress,
  compact = false,
  className,
}: {
  icon: LucideIcon;
  tone: Tone;
  label: string;
  value: string;
  support?: string;
  /** 0–100 */
  progress?: number;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-line bg-surface shadow-card transition-shadow hover:shadow-soft",
        compact ? "p-4" : "p-5",
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "grid shrink-0 place-items-center rounded-[10px]",
            compact ? "h-8 w-8" : "h-9 w-9",
            TONE_CHIP[tone],
          )}
        >
          <Icon className={compact ? "h-4 w-4" : "h-[18px] w-[18px]"} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13px] text-ink-soft">{label}</p>
          <p
            className={cn(
              "font-semibold tracking-tight text-ink",
              compact ? "text-lg" : "text-xl",
            )}
          >
            {value}
          </p>
        </div>
      </div>
      {typeof progress === "number" && (
        <div className="mt-4">
          <ProgressBar value={progress} color={TONE_BAR[tone]} />
        </div>
      )}
      {support && (
        <p className={cn("text-xs text-ink-soft", compact ? "mt-2.5" : "mt-3")}>
          {support}
        </p>
      )}
    </div>
  );
}
