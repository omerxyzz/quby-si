import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/utils";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  /** show a tiny notification dot */
  dot?: boolean;
  bordered?: boolean;
}

export function IconButton({
  children,
  dot,
  bordered,
  className,
  ...rest
}: Props) {
  return (
    <button
      type="button"
      className={cn(
        "relative grid h-9 w-9 shrink-0 place-items-center rounded-[10px] text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink",
        bordered && "border border-line bg-surface",
        className,
      )}
      {...rest}
    >
      {children}
      {dot && (
        <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full border-2 border-surface bg-coral" />
      )}
    </button>
  );
}
