import type { LucideIcon } from "lucide-react";
import { cn } from "../../lib/utils";
import type { ReactNode } from "react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="relative mb-4">
        <span className="absolute -left-3 -top-2 h-3 w-3 rounded-full bg-yellow-soft" />
        <span className="absolute -right-2 top-6 h-2 w-2 rounded-full bg-blue-soft" />
        <span className="grid h-16 w-16 rotate-3 place-items-center rounded-2xl bg-brand-soft text-brand-ink shadow-card">
          <Icon className="h-7 w-7" strokeWidth={1.75} />
        </span>
      </div>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-[280px] text-[13px] leading-relaxed text-ink-soft">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
