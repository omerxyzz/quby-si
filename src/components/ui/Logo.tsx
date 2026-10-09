import { cn } from "../../lib/utils";

/**
 * Quby.si wordmark — the "Q" carries the brand gradient,
 * the rest follows the current text color (adapts to dark mode).
 */
export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "font-logo text-[21px] font-bold leading-none tracking-tight text-ink",
        className,
      )}
    >
      <span className="bg-gradient-to-r from-brand to-accent-blue bg-clip-text text-transparent">
        Q
      </span>
      uby.si
    </span>
  );
}
