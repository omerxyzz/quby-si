import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/utils";

type Size = "sm" | "md";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  size?: Size;
}

const SIZES: Record<Size, string> = {
  sm: "h-8 gap-1.5 rounded-[10px] px-3 text-[13px]",
  md: "h-10 gap-2 rounded-xl px-4 text-sm",
};

export function SecondaryButton({
  children,
  size = "md",
  className,
  ...rest
}: Props) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex select-none items-center justify-center border border-line bg-surface font-medium text-ink transition-all hover:border-ink-soft/40 hover:bg-surface-2 active:scale-[0.99]",
        SIZES[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
