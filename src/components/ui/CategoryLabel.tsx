import { cn } from "../../lib/utils";
import { CATEGORIES, type CategoryId } from "../../data/categories";

export function CategoryLabel({
  category,
  className,
}: {
  category: CategoryId;
  className?: string;
}) {
  const cat = CATEGORIES[category];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium",
        cat.chip,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", cat.dot)} />
      {cat.label}
    </span>
  );
}
