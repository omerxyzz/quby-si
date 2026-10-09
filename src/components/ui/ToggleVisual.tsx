import { cn } from "../../lib/utils";

/** Static toggle visual — on/off appearance only. */
export function ToggleVisual({
  on,
  label,
}: {
  on: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full transition-colors",
        on ? "bg-brand" : "bg-line",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-card transition-all",
          on ? "left-[22px]" : "left-0.5",
        )}
      />
    </button>
  );
}
