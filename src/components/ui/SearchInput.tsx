import { Search } from "lucide-react";
import { cn } from "../../lib/utils";

export function SearchInput({
  placeholder = "Ara…",
  shortcut,
  className,
}: {
  placeholder?: string;
  shortcut?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
      <input
        type="text"
        placeholder={placeholder}
        className="h-10 w-full rounded-xl border border-line bg-surface pl-9 pr-14 text-sm text-ink outline-none transition placeholder:text-ink-soft/70 focus:border-brand/60 focus:ring-4 focus:ring-brand/10"
      />
      {shortcut && (
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-line bg-surface-2 px-1.5 py-0.5 text-[10.5px] font-medium text-ink-soft">
          {shortcut}
        </kbd>
      )}
    </div>
  );
}
