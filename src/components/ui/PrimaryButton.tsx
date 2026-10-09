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

export function PrimaryButton({
  children,
  size = "md",
  className,
  ...rest
}: Props) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex select-none items-center justify-center bg-brand font-medium text-white shadow-card transition-all hover:bg-brand-strong active:scale-[0.99]",
        SIZES[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
