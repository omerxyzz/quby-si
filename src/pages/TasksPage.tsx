import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  LayoutGrid,
  List,
  ListTodo,
  Plus,
  Trash2,
} from "lucide-react";
import { cn } from "../lib/utils";
import { api } from "../lib/api";
import { useDataRefresh, notifyDataChanged } from "../lib/refresh";
import { useI18n } from "../i18n";
import { activeAreaFromHash } from "../lib/areas";
import type { Task } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { MetricCard } from "../components/ui/MetricCard";
import { Search } from "lucide-react";
import { DropdownVisual } from "../components/ui/DropdownVisual";
import { PrimaryButton } from "../components/ui/PrimaryButton";
import { SecondaryButton } from "../components/ui/SecondaryButton";
import { TaskRow } from "../components/tasks/TaskRow";
import { TaskCard } from "../components/tasks/TaskCard";
import { TaskFormModal } from "../components/tasks/TaskFormModal";
import { isoToday } from "../lib/today";

type TabId = "tumu" | "bugun" | "yaklasan" | "tamamlanan";
type Layout = "liste" | "izgara";

function isoAddDays(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function groupOf(task: Task): "geciken" | "bugun" | "yarin" | "bu-hafta" | "daha-sonra" {
  if (!task.completed && task.dueDate && task.dueDate < isoToday()) return "geciken";
  const today = isoToday();
  const weekEnd = isoAddDays(7);
  if (task.dueDate === today) return "bugun";
  if (task.dueDate === isoAddDays(1)) return "yarin";
  if (task.dueDate && task.dueDate <= weekEnd) return "bu-hafta";
  return "daha-sonra";
}

const GROUP_KEY: Record<string, string> = {
  geciken: "overdue",
  bugun: "today",
  yarin: "tomorrow",
  "bu-hafta": "thisWeek",
  "daha-sonra": "later",
};
const GROUP_ORDER = ["geciken", "bugun", "yarin", "bu-hafta", "daha-sonra"] as const;

export function TasksPage() {
  const { t } = useI18n();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabId>("tumu");
  const [layout, setLayout] = useState<Layout>("liste");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("tumu");
  const [sort, setSort] = useState("tarih");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);

  // Sol menüdeki Alanlarım tıklaması: /tasks?alan=<id> → kategori filtresi.
  useEffect(() => {
    const apply = () => setCategoryFilter(activeAreaFromHash() ?? "tumu");
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ tasks: Task[] }>("/tasks");
      setTasks(res.tasks);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Başka yerden (sol menü "Yeni görev", sesli plan, alan filtresi akışı) gelen değişiklikler.
  useDataRefresh(() => void load());

  const toggle = async (task: Task) => {
    setTasks((current) =>
      current.map((t) => (t.id === task.id ? { ...t, completed: !t.completed } : t)),
    );
    try {
      await api.post(`/tasks/${task.id}/toggle`);
      notifyDataChanged(); // sol menüdeki alan sayaçları
    } catch {
      void load();
    }
  };

  const filtered = useMemo(() => {
    const today = isoToday();
    let list = [...tasks];
    if (tab === "bugun") list = list.filter((t) => t.dueDate === today || (!t.completed && t.dueDate && t.dueDate < today));
    if (tab === "yaklasan") list = list.filter((t) => !t.completed && t.dueDate && t.dueDate > today);
    if (tab === "tamamlanan") list = list.filter((t) => t.completed);
    if (categoryFilter !== "tumu") list = list.filter((t) => t.category === categoryFilter);
    if (search.trim()) {
      const q = search.trim().toLocaleLowerCase("tr");
      list = list.filter((t) => t.title.toLocaleLowerCase("tr").includes(q));
    }
    if (sort === "oncelik") {
      const rank = { yuksek: 0, orta: 1, dusuk: 2 } as const;
      list.sort((a, b) => rank[a.priority] - rank[b.priority]);
    } else if (sort === "kategori") {
      list.sort((a, b) => a.category.localeCompare(b.category, "tr"));
    } else {
      list.sort((a, b) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999"));
    }
    return list;
  }, [tasks, tab, categoryFilter, search, sort]);

  const counts = useMemo(
    () => ({
      tumu: tasks.length,
      bugun: tasks.filter((t) => t.dueDate === isoToday()).length,
      yaklasan: tasks.filter((t) => !t.completed && t.dueDate && t.dueDate > isoToday()).length,
      tamamlanan: tasks.filter((t) => t.completed).length,
    }),
    [tasks],
  );

  const selected = tasks.find((t) => t.id === selectedId) ?? null;
  const devaming = tasks.filter((t) => !t.completed).length;
  const geciken = tasks.filter((t) => !t.completed && t.dueDate && t.dueDate < isoToday()).length;

  const grouped = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of filtered) {
      const key = groupOf(task);
      const list = map.get(key) ?? [];
      list.push(task);
      map.set(key, list);
    }
    return map;
  }, [filtered]);

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (task: Task) => {
    setEditing(task);
    setFormOpen(true);
  };

  const TABS: { id: TabId; label: string; count: number }[] = [
    { id: "tumu", label: t("tasks.tab.all"), count: counts.tumu },
    { id: "bugun", label: t("tasks.tab.today"), count: counts.bugun },
    { id: "yaklasan", label: t("tasks.tab.upcoming"), count: counts.yaklasan },
    { id: "tamamlanan", label: t("tasks.tab.done"), count: counts.tamamlanan },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("page.tasks.title")}
        subtitle={t("page.tasks.subtitle")}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricCard compact icon={ListTodo} tone="brand" label={t("tasks.metric.total")} value={String(tasks.length)} />
        <MetricCard compact icon={CheckCircle2} tone="success" label={t("tasks.metric.done")} value={String(counts.tamamlanan)} />
        <MetricCard compact icon={Clock} tone="blue" label={t("tasks.metric.ongoing")} value={String(devaming)} />
        <MetricCard compact icon={AlertCircle} tone="coral" label={t("tasks.metric.overdue")} value={String(geciken)} />
      </div>

      {/* Araç çubuğu */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-line bg-surface p-3 shadow-card">
        <div className="relative min-w-0 flex-1 md:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
          <input
            aria-label={t("tasks.searchPlaceholder")}
            placeholder={t("tasks.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-sm outline-none transition placeholder:text-ink-soft/70 focus:border-brand/60 focus:ring-4 focus:ring-brand/10"
          />
        </div>
        <DropdownVisual
          label={t("tasks.filter")}
          className="min-w-[140px] flex-1 sm:min-w-0 sm:flex-none"
          value={categoryFilter}
          onChange={setCategoryFilter}
          options={[
            { value: "tumu", label: t("tasks.allCategories") },
            { value: "universite", label: t("cat.universite") },
            { value: "kisisel", label: t("cat.kisisel") },
            { value: "is", label: t("cat.is") },
            { value: "projeler", label: t("cat.projeler") },
          ]}
        />
        <DropdownVisual
          label={t("tasks.sort")}
          className="min-w-[140px] flex-1 sm:min-w-0 sm:flex-none"
          value={sort}
          onChange={setSort}
          options={[
            { value: "tarih", label: t("tasks.sortDate") },
            { value: "oncelik", label: t("tasks.sortPriority") },
            { value: "kategori", label: t("tasks.sortCategory") },
          ]}
        />
        <div className="ml-auto flex items-center gap-2.5">
          <div className="inline-flex items-center gap-0.5 rounded-xl border border-line bg-surface p-0.5">
            <button
              type="button"
              aria-label={t("tasks.viewList")}
              title={t("tasks.viewList")}
              onClick={() => setLayout("liste")}
              className={cn(
                "grid h-8 w-8 place-items-center rounded-[10px] transition-colors",
                layout === "liste" ? "bg-surface-2 text-ink shadow-card" : "text-ink-soft hover:text-ink",
              )}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label={t("tasks.viewGrid")}
              title={t("tasks.viewGrid")}
              onClick={() => setLayout("izgara")}
              className={cn(
                "grid h-8 w-8 place-items-center rounded-[10px] transition-colors",
                layout === "izgara" ? "bg-surface-2 text-ink shadow-card" : "text-ink-soft hover:text-ink",
              )}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
          <PrimaryButton onClick={openNew}>
            <Plus className="h-4 w-4" />
            Görev ekle
          </PrimaryButton>
        </div>
      </div>

      {/* Sekmeler */}
      <div className="flex flex-wrap items-center gap-1.5">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-[13px] font-medium transition-colors",
              tab === item.id
                ? "bg-brand-soft text-brand-ink"
                : "text-ink-soft hover:bg-surface-2 hover:text-ink",
            )}
          >
            {item.label}
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10.5px] tabular-nums",
                tab === item.id ? "bg-white/70 text-brand-ink" : "bg-surface-2 text-ink-soft",
              )}
            >
              {item.count}
            </span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          {loading && (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-14 animate-pulse rounded-xl bg-surface-2" />
              ))}
            </div>
          )}
          {!loading && filtered.length === 0 && (
            <div className="rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-12 text-center">
              <p className="text-sm font-semibold text-ink">{t("tasks.empty")}</p>
              <p className="mt-1 text-[13px] text-ink-soft">
                Yeni bir görev ekleyerek başla.
              </p>
              <div className="mt-4">
                <PrimaryButton size="sm" onClick={openNew}>
                  <Plus className="h-3.5 w-3.5" />
                  Görev ekle
                </PrimaryButton>
              </div>
            </div>
          )}
          {!loading &&
            layout === "liste" &&
            GROUP_ORDER.filter((key) => grouped.has(key)).map((key) => (
              <section key={key}>
                <div className="mb-2 flex items-center gap-2 px-1">
                  <h3
                    className={cn(
                      "text-[13px] font-semibold",
                      key === "geciken" ? "text-coral-ink" : "text-ink",
                    )}
                  >
                    {t(`tasks.group.${GROUP_KEY[key]}`)}
                  </h3>
                  <span className="text-[11px] text-ink-soft">
                    {grouped.get(key)!.length} görev
                  </span>
                </div>
                <div className="rounded-2xl border border-line bg-surface px-1.5 py-1 shadow-card">
                  <ul className="divide-y divide-line/60">
                    {grouped.get(key)!.map((task) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        onToggle={() => void toggle(task)}
                        onClick={() => setSelectedId(task.id)}
                      />
                    ))}
                  </ul>
                </div>
              </section>
            ))}
          {!loading &&
            layout === "izgara" &&
            GROUP_ORDER.filter((key) => grouped.has(key)).map((key) => (
              <section key={key}>
                <div className="mb-2 flex items-center gap-2 px-1">
                  <h3 className="text-[13px] font-semibold text-ink">{t(`tasks.group.${GROUP_KEY[key]}`)}</h3>
                  <span className="text-[11px] text-ink-soft">
                    {grouped.get(key)!.length} görev
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                  {grouped.get(key)!.map((task) => (
                    <div
                      key={task.id}
                      onClick={() => setSelectedId(task.id)}
                      className={cn(
                        selectedId === task.id && "ring-2 ring-brand/50 rounded-2xl",
                      )}
                    >
                      <TaskCard task={task} />
                    </div>
                  ))}
                </div>
              </section>
            ))}
        </div>

        {/* Detay paneli */}
        <aside className="min-w-0">
          <div className="mb-2 flex items-center justify-between px-1">
            <h3 className="text-[13px] font-semibold text-ink">{t("tasks.detail")}</h3>
            {selected && (
              <span className="rounded-full bg-success-soft px-2 py-0.5 text-[10.5px] font-medium text-success-ink">
                seçili
              </span>
            )}
          </div>
          {selected ? (
            <div className="xl:sticky xl:top-20">
              <SelectedTaskPanel
                task={selected}
                onToggle={() => void toggle(selected)}
                onEdit={() => openEdit(selected)}
                onDeleted={() => {
                  setSelectedId(null);
                  void load();
                }}
                onChanged={() => void load()}
              />
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-10 text-center">
              <p className="text-[13px] text-ink-soft">
                {t("tasks.detailHint")}
              </p>
            </div>
          )}
        </aside>
      </div>

      <TaskFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={() => void load()}
        task={editing}
      />
    </div>
  );
}

function SelectedTaskPanel({
  task,
  onToggle,
  onEdit,
  onDeleted,
  onChanged,
}: {
  task: Task;
  onToggle: () => void;
  onEdit: () => void;
  onDeleted: () => void;
  onChanged: () => void;
}) {
  const { t } = useI18n();
  const [newSubtask, setNewSubtask] = useState("");
  const [busy, setBusy] = useState(false);

  const addSubtask = async () => {
    const title = newSubtask.trim();
    if (!title) return;
    setBusy(true);
    try {
      await api.post(`/tasks/${task.id}/subtasks`, { title });
      setNewSubtask("");
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const toggleSubtask = async (id: string, done: boolean) => {
    await api.patch(`/tasks/subtasks/${id}`, { done: !done });
    onChanged();
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      <div className="flex items-start justify-between gap-3 border-b border-line p-5">
        <div className="flex items-start gap-3">
          <button type="button" onClick={onToggle} aria-label="Tamamlandı olarak işaretle">
            <TaskRowCheckBox checked={task.completed} />
          </button>
          <div>
            <h3 className="text-[15px] font-semibold leading-snug text-ink">{task.title}</h3>
            <p className="mt-0.5 text-xs text-ink-soft">
              Oluşturma: {task.createdAt.slice(0, 10)}
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Görevi sil"
          onClick={async () => {
            await api.del(`/tasks/${task.id}`);
            onDeleted();
            notifyDataChanged(); // sol menüdeki alan sayaçları
          }}
          className="grid h-9 w-9 place-items-center rounded-[10px] text-ink-soft transition-colors hover:bg-coral-soft hover:text-coral-ink"
        >
          <Trash2 className="h-[18px] w-[18px]" />
        </button>
      </div>

      <div className="space-y-5 p-5">
        {task.notes && (
          <p className="text-[13px] leading-relaxed text-ink-soft">{task.notes}</p>
        )}

        <div className="grid grid-cols-2 gap-3 text-[13px]">
          <div className="rounded-xl bg-surface-2/70 p-3">
            <p className="text-[11px] text-ink-soft">Son tarih</p>
            <p className="mt-0.5 font-medium tabular-nums text-ink">
              {task.dueDate ? `${task.dueDate}${task.dueTime ? ` · ${task.dueTime}` : ""}` : t("common.none")}
            </p>
          </div>
          <div className="rounded-xl bg-surface-2/70 p-3">
            <p className="text-[11px] text-ink-soft">Öncelik / Kategori</p>
            <p className="mt-0.5 font-medium text-ink">
              {t(`tasks.prio.${task.priority === "yuksek" ? "high" : task.priority === "orta" ? "medium" : "low"}`)} ·{" "}
              {t(`cat.${task.category}`)}
            </p>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-[13px] font-semibold text-ink">{t("tasks.subtasks")}</h4>
            <span className="text-[11px] text-ink-soft">
              {task.subtasks.filter((s) => s.done).length}/{task.subtasks.length}
            </span>
          </div>
          <ul className="space-y-1">
            {task.subtasks.map((sub) => (
              <li key={sub.id}>
                <button
                  type="button"
                  onClick={() => void toggleSubtask(sub.id, sub.done)}
                  className="group flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-surface-2/70"
                >
                  <TaskRowCheckBox checked={sub.done} />
                  <span
                    className={
                      sub.done
                        ? "text-[13px] text-ink-soft line-through decoration-ink-soft/40"
                        : "text-[13px] text-ink"
                    }
                  >
                    {sub.title}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2">
            <input
              value={newSubtask}
              onChange={(e) => setNewSubtask(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void addSubtask()}
              placeholder={t("tasks.newTask")}
              maxLength={180}
              className="h-9 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-[13px] outline-none transition placeholder:text-ink-soft/70 focus:border-brand/60 focus:ring-4 focus:ring-brand/10"
            />
            <SecondaryButton size="sm" onClick={() => void addSubtask()} disabled={busy}>
              Ekle
            </SecondaryButton>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-line bg-surface-2/40 px-5 py-3.5">
        <SecondaryButton size="sm" onClick={onEdit}>
          Düzenle
        </SecondaryButton>
      </div>
    </div>
  );
}

function TaskRowCheckBox({ checked }: { checked: boolean }) {
  return (
    <span
      className={cn(
        "grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition-colors",
        checked ? "border-success bg-success" : "border-line bg-surface",
      )}
    >
      {checked && (
        <span className="text-[10px] font-bold leading-none text-white">✓</span>
      )}
    </span>
  );
}
