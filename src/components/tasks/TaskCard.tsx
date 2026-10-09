import { cn } from "../../lib/utils";
import type { Task } from "../../lib/types";
import { CategoryLabel } from "../ui/CategoryLabel";
import { PriorityIndicator } from "../ui/PriorityIndicator";
import { CheckBoxVisual } from "./TaskRow";

export function TaskCard({ task }: { task: Task }) {
  return (
    <article className="group flex flex-col rounded-2xl border border-line bg-surface p-4 shadow-card transition-all hover:border-ink-soft/25 hover:shadow-soft">
      <div className="flex items-start gap-3">
        <CheckBoxVisual checked={task.completed} className="mt-0.5" />
        <div className="min-w-0">
          <h3
            className={cn(
              "text-sm font-semibold leading-snug",
              task.completed
                ? "text-ink-soft line-through decoration-ink-soft/40"
                : "text-ink",
            )}
          >
            {task.title}
          </h3>
          <p className="mt-1 text-xs text-ink-soft">
            {task.dueDate ? `Son: ${task.dueDate}${task.dueTime ? ` · ${task.dueTime}` : ""}` : "Tarih belirlenmedi"}
          </p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2 border-t border-line/70 pt-3">
        <CategoryLabel category={task.category} />
        <PriorityIndicator priority={task.priority} />
      </div>
      {task.subtasks && (
        <p className="mt-2 text-[11.5px] text-ink-soft">
          {task.subtasks.filter((s) => s.done).length}/{task.subtasks.length} alt görev tamamlandı
        </p>
      )}
    </article>
  );
}
