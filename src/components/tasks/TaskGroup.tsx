import type { Task } from "../../lib/types";
import { TaskRow } from "./TaskRow";

export function TaskGroup({
  label,
  tasks,
}: {
  label: string;
  tasks: Task[];
}) {
  if (tasks.length === 0) return null;
  return (
    <section>
      <div className="mb-2 flex items-center gap-2 px-1">
        <h3 className="text-[13px] font-semibold text-ink">{label}</h3>
        <span className="text-[11px] text-ink-soft">
          {tasks.length} görev
        </span>
      </div>
      <div className="rounded-2xl border border-line bg-surface px-1.5 py-1 shadow-card">
        <ul className="divide-y divide-line/60">
          {tasks.map((task) => (
            <TaskRow key={task.id} task={task} />
          ))}
        </ul>
      </div>
    </section>
  );
}
