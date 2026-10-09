import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "../../lib/utils";

export interface DropdownOption {
  value: string;
  label: string;
}

/** Visual-only dropdown control (prototype affordance, no real filtering). */
export function DropdownVisual({
  label,
  options,
  value,
  onChange,
  className,
  menuClassName,
}: {
  label: string;
  options: DropdownOption[];
  value: string;
  onChange?: (value: string) => void;
  className?: string;
  menuClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  const current = options.find((o) => o.value === value);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 w-full items-center gap-2 whitespace-nowrap rounded-xl border border-line bg-surface px-3 text-sm text-ink transition-colors hover:border-ink-soft/40"
      >
        <span className="text-ink-soft">{label}:</span>
        <span className="font-medium">{current?.label ?? "Seç"}</span>
        <ChevronDown
          className={cn("h-4 w-4 text-ink-soft transition-transform", open && "rotate-180")}
        />
      </button>
      {open && (
        <div
          className={cn(
            "qd-fade-in absolute right-0 z-20 mt-1.5 w-48 rounded-xl border border-line bg-surface p-1 shadow-lift",
            menuClassName,
          )}
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                onChange?.(option.value);
                setOpen(false);
              }}
              className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] text-ink transition-colors hover:bg-surface-2"
            >
              {option.label}
              {option.value === value && (
                <Check className="h-3.5 w-3.5 shrink-0 text-brand" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
