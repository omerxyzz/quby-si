import { Check } from "lucide-react";
import { cn } from "../../lib/utils";
import type { Task } from "../../lib/types";
import { CategoryLabel } from "../ui/CategoryLabel";
import { PriorityIndicator } from "../ui/PriorityIndicator";

export function CheckBoxVisual({
  checked,
  className,
}: {
  checked: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition-colors",
        checked
          ? "border-success bg-success"
          : "border-line bg-surface group-hover:border-ink-soft/60",
        className,
      )}
    >
      {checked && <Check className="h-3 w-3 text-white" strokeWidth={3.5} />}
    </span>
  );
}

export function TaskRow({
  task,
  onToggle,
  onClick,
}: {
  task: Task;
  onToggle?: () => void;
  onClick?: () => void;
}) {
  return (
    <li
      className={cn(
        "group flex cursor-pointer items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-surface-2/70",
      )}
      onClick={onClick}
    >
      <button
        type="button"
        aria-label={task.completed ? "Tamamlanmadı olarak işaretle" : "Tamamlandı olarak işaretle"}
        onClick={(event) => {
          event.stopPropagation();
          onToggle?.();
        }}
      >
        <CheckBoxVisual checked={task.completed} />
      </button>
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "truncate text-sm font-medium",
            task.completed
              ? "text-ink-soft line-through decoration-ink-soft/40"
              : "text-ink",
          )}
        >
          {task.title}
        </p>
        {task.subtasks.length > 0 && (
          <p className="mt-0.5 text-[11.5px] text-ink-soft">
            {task.subtasks.filter((s) => s.done).length}/{task.subtasks.length} alt görev
          </p>
        )}
      </div>
      {task.dueTime && (
        <span className="hidden shrink-0 text-xs tabular-nums text-ink-soft sm:block">
          {task.dueTime}
        </span>
      )}
      <CategoryLabel category={task.category} className="hidden sm:inline-flex" />
      <PriorityIndicator priority={task.priority} showLabel={false} className="shrink-0" />
    </li>
  );
}
