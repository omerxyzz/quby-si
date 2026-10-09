import { cn } from "../../lib/utils";

export function ProgressBar({
  value,
  color = "bg-brand",
  className,
}: {
  /** 0–100 */
  value: number;
  color?: string;
  className?: string;
}) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      role="presentation"
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-line", className)}
    >
      <div
        className={cn("h-full rounded-full transition-[width]", color)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
