import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Languages,
  ListTodo,
  Mic,
  NotebookPen,
  Sparkles,
  Timer,
} from "lucide-react";
import { cn } from "../lib/utils";
import { api } from "../lib/api";
import { useDataRefresh } from "../lib/refresh";
import type { DashboardData, CalEvent } from "../lib/types";
import { CATEGORIES, type CategoryId } from "../data/categories";
import { formatLongDate, parseISO } from "../lib/date";
import { isoToday, isoAddDays } from "../lib/today";
import { timelineRange } from "../lib/timeline";
import { openVoicePlan } from "../lib/voicePlan";
import { useAuth } from "../auth/AuthContext";
import { useI18n } from "../i18n";
import { MetricCard } from "../components/ui/MetricCard";
import { Segmented } from "../components/ui/Segmented";
import { DayTimeline } from "../components/calendar/DayTimeline";
import { TaskRow } from "../components/tasks/TaskRow";
import { CategoryLabel } from "../components/ui/CategoryLabel";
import { TaskFormModal } from "../components/tasks/TaskFormModal";
import type { Task } from "../lib/types";

type ScheduleView = "liste" | "zaman";

const UPCOMING_ICONS: Partial<Record<CategoryId, typeof Languages>> = {
  universite: Languages,
  kisisel: Coffee,
  projeler: NotebookPen,
};

function minutesNow(): number {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} dk`;
  if (m === 0) return `${h} sa`;
  return `${h} sa ${m} dk`;
}

export function DashboardPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [scheduleView, setScheduleView] = useState<ScheduleView>("zaman");
  const [date, setDate] = useState(isoToday());
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [bannerHidden, setBannerHidden] = useState(false);
  const [resendState, setResendState] = useState<"idle" | "sent" | "error">("idle");

  const load = useCallback(async (targetDate: string) => {
    try {
      const res = await api.get<DashboardData>(`/dashboard?date=${targetDate}`);
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("dashboard.loadError"));
    }
  }, []);

  useEffect(() => {
    void load(date);
  }, [date, load]);

  useDataRefresh(() => void load(date));

  const toggleTask = async (id: string) => {
    setData((current) =>
      current
        ? {
            ...current,
            tasks: current.tasks.map((t) =>
              t.id === id ? { ...t, completed: !t.completed } : t,
            ),
          }
        : current,
    );
    try {
      await api.post(`/tasks/${id}/toggle`);
    } catch {
      void load(date);
    }
  };

  const firstName = user?.name.split(" ")[0] ?? "";
  const hour = new Date().getHours();
  const greeting =
    hour < 11 ? t("dashboard.gMorning") : hour < 18 ? t("dashboard.gAfternoon") : t("dashboard.gEvening");

  const tasksTotal = data?.tasks.length ?? 0;
  const tasksDone = data?.tasks.filter((t) => t.completed).length ?? 0;
  const highPriority = data?.tasks.filter((t) => !t.completed && t.priority === "yuksek").length ?? 0;
  const focusTarget = 180;
  const focus = data?.focusMinutes ?? 0;

  const dashboardTasksAsTasks: Task[] = (data?.tasks ?? []).map((t) => ({
    id: t.id,
    title: t.title,
    notes: null,
    category: t.category,
    priority: t.priority,
    dueDate: date,
    dueTime: t.dueTime,
    completed: t.completed,
    subtasks: [],
    createdAt: "",
    updatedAt: "",
  }));

  return (
    <div className="space-y-6">
      {/* Karşılama */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight text-ink">
            {greeting}, {firstName} 👋
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            {t("page.dashboard.subtitle")}
          </p>
        </div>
        <div className="flex w-full flex-col items-end gap-1.5 sm:w-auto">
          <span className="pr-1 text-[13px] font-medium text-ink-soft">
            {formatLongDate(parseISO(date))}
          </span>
          <div className="flex w-full flex-col items-stretch gap-2 sm:w-auto sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => openVoicePlan()}
              className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-xl bg-brand px-3.5 text-[13px] font-medium text-white shadow-card transition-colors hover:bg-brand/90 sm:w-auto"
            >
              <Mic className="h-4 w-4" /> Ses ile Planla
            </button>
            <div className="inline-flex overflow-hidden rounded-xl border border-line bg-surface shadow-card">
            <button
              type="button"
              aria-label={t("common.previousDay")}
              onClick={() => setDate(isoAddDays(-1))}
              className="grid h-8 w-8 place-items-center text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setDate(isoToday())}
              className="grid h-8 place-items-center border-x border-line px-3 text-[13px] font-medium text-ink transition-colors hover:bg-surface-2"
            >
              {t("common.today")}
            </button>
            <button
              type="button"
              aria-label={t("common.nextDay")}
              onClick={() => setDate(isoAddDays(1))}
              className="grid h-8 w-8 place-items-center text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            </div>
          </div>
        </div>
      </div>


      {user && !user.emailVerified && !bannerHidden && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-yellow-soft bg-yellow-soft/60 px-5 py-3.5">
          <Sparkles className="h-4 w-4 shrink-0 text-yellow-ink" />
          <p className="min-w-0 flex-1 text-[13px] text-yellow-ink">
            {t("dashboard.verifyBanner")}
          </p>
          <button
            type="button"
            onClick={async () => {
              try {
                await api.post("/auth/resend");
                setResendState("sent");
              } catch {
                setResendState("error");
              }
            }}
            className="rounded-lg bg-yellow-ink/90 px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-yellow-ink"
          >
            {resendState === "sent" ? t("dashboard.resent") : resendState === "error" ? t("dashboard.resendWait") : t("dashboard.resend")}
          </button>
          <button
            type="button"
            aria-label={t("common.close")}
            onClick={() => setBannerHidden(true)}
            className="text-yellow-ink/70 transition-colors hover:text-yellow-ink"
          >
            ✕
          </button>
        </div>
      )}

      {/* Günlük metrikler */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          icon={ListTodo}
          tone="brand"
          label={t("dashboard.tasksToday")}
          value={String(tasksTotal)}
          support={highPriority > 0 ? t("dashboard.highPriorityNote", { n: highPriority }) : t("dashboard.allPlanned")}
        />
        <MetricCard
          icon={CheckCircle2}
          tone="success"
          label={t("dashboard.done")}
          value={String(tasksDone)}
          progress={tasksTotal ? Math.round((tasksDone / tasksTotal) * 100) : 0}
          support={`${tasksTotal} görevden ${tasksDone} tamamlandı`}
        />
        <MetricCard
          icon={Timer}
          tone="yellow"
          label={t("dashboard.focus")}
          value={formatDuration(focus)}
          support={
            focus >= focusTarget
              ? t("dashboard.goalDone")
              : `Günlük hedefe ${formatDuration(focusTarget - focus)} kaldı`
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-6">
          {/* Günün akışı */}
          <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h2 className="text-[15px] font-semibold tracking-tight text-ink">
                  {t("dashboard.scheduleTitle")}
                </h2>
                <p className="text-[13px] text-ink-soft">Gününü bir bakışta gör.</p>
              </div>
              <Segmented
                value={scheduleView}
                onChange={setScheduleView}
                options={[
                  { value: "liste", label: t("dashboard.viewList") },
                  { value: "zaman", label: t("dashboard.viewTimeline") },
                ]}
              />
            </div>

            <div className="px-4 py-5 sm:px-5">
              {(data?.events.length ?? 0) === 0 ? (
                <p className="py-10 text-center text-[13px] text-ink-soft">
                  {t("dashboard.noEvents")}{" "}
                  <a href="#/calendar" className="font-medium text-brand-ink hover:text-brand">
                    {t("dashboard.addToCalendar")}
                  </a>
                </p>
              ) : scheduleView === "zaman" ? (
                <DayTimeline
                  events={data!.events}
                  {...timelineRange(data!.events)}
                  nowMinutes={date === isoToday() ? minutesNow() : undefined}
                />
              ) : (
                <ul className="space-y-2">
                  {data!.events.map((event) => (
                    <li
                      key={event.id}
                      className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-3 transition-colors hover:bg-surface-2/60"
                    >
                      <span className="w-[86px] shrink-0 text-[11.5px] leading-4 tabular-nums text-ink-soft">
                        {event.start} – {event.end}
                      </span>
                      <span
                        className={cn(
                          "h-2 w-2 shrink-0 rounded-full",
                          CATEGORIES[event.category].dot,
                        )}
                      />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
                        {event.title}
                      </span>
                      <CategoryLabel category={event.category} />
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <a
              href="#/calendar"
              className="flex items-center gap-1.5 border-t border-line px-5 py-3.5 text-[13px] font-medium text-brand-ink transition-colors hover:bg-brand-soft/40"
            >
              Takvimin tamamını gör
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </section>

          {/* Bugünün görevleri */}
          <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div className="flex items-center gap-2.5">
                <h2 className="text-[15px] font-semibold tracking-tight text-ink">
                  {t("dashboard.upcomingToday")}
                </h2>
                <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium tabular-nums text-ink-soft">
                  {tasksDone}/{tasksTotal}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setTaskModalOpen(true)}
                  className="text-[13px] font-medium text-brand-ink transition-colors hover:text-brand"
                >
                  + Görev
                </button>
                <a
                  href="#/tasks"
                  className="flex items-center gap-1 text-[13px] font-medium text-brand-ink transition-colors hover:text-brand"
                >
                  Tüm görevler
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
            {error && (
              <p className="px-5 py-4 text-[13px] text-coral-ink">{error}</p>
            )}
            <ul className="divide-y divide-line/60 px-1.5 py-1">
              {dashboardTasksAsTasks.map((task) => (
                <TaskRow key={task.id} task={task} onToggle={() => void toggleTask(task.id)} />
              ))}
              {tasksTotal === 0 && (
                <li className="px-4 py-8 text-center text-[13px] text-ink-soft">
                  {t("dashboard.noTasksToday")}
                </li>
              )}
            </ul>
          </section>

          {/* Motivasyon */}
          <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface px-5 py-4 shadow-card">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-brand-soft text-brand-ink">
              <Sparkles className="h-4 w-4" />
            </span>
            <p className="text-[13px] leading-relaxed text-ink-soft">
              Her şeyi bugün bitirmek zorunda değilsin. Bir sonraki küçük adım yeterli.
            </p>
          </div>
        </div>

        {/* Sağ panel */}
        <aside className="min-w-0 space-y-6">
          <section className="rounded-2xl border border-line bg-surface shadow-card">
            <h2 className="border-b border-line px-5 py-4 text-[15px] font-semibold tracking-tight text-ink">
              Sıradaki
            </h2>
            {(data?.nextEvents.length ?? 0) === 0 ? (
              <p className="px-5 py-6 text-[13px] text-ink-soft">
                Yaklaşan etkinlik görünmüyor.
              </p>
            ) : (
              <ul className="divide-y divide-line/60 px-2 py-1.5">
                {data!.nextEvents.map((event: CalEvent) => {
                  const Icon = UPCOMING_ICONS[event.category] ?? Clock;
                  return (
                    <li
                      key={event.id}
                      className="flex items-center gap-3 rounded-xl px-3 py-3 transition-colors hover:bg-surface-2/60"
                    >
                      <span className="w-[38px] shrink-0 text-[13px] font-semibold tabular-nums text-ink">
                        {event.start}
                      </span>
                      <span
                        className={cn(
                          "grid h-8 w-8 shrink-0 place-items-center rounded-[10px]",
                          CATEGORIES[event.category].chip,
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-medium text-ink">
                          {event.title}
                        </span>
                        <span className="block text-[11px] text-ink-soft">
                          {event.date === isoToday() ? t("common.today") : formatLongDate(parseISO(event.date))}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-soft">
              Günün hedefi
            </p>
            <div className="mt-3 flex items-center gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] text-ink-soft">{t("dashboard.dailyGoal")}</p>
                <p className="mt-0.5 text-[15px] font-semibold leading-snug text-ink">
                  {data?.goal.total ?? 5} önemli işi tamamla.
                </p>
                <p className="mt-1.5 text-[11.5px] text-ink-soft">
                  {data?.goal.done ?? 0}/{data?.goal.total ?? 5} tamamlandı
                </p>
              </div>
              <GoalRing value={data?.goal.done ?? 0} total={data?.goal.total ?? 5} />
            </div>
          </section>

          <div className="flex items-center gap-2 px-1 text-[11.5px] text-ink-soft">
            <Clock className="h-3.5 w-3.5" />
            Odak hedefi: günde 3 saat
          </div>
        </aside>
      </div>

      <TaskFormModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        onSaved={() => void load(date)}
        defaultDate={date}
      />
    </div>
  );
}

function GoalRing({ value, total }: { value: number; total: number }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const ratio = total > 0 ? Math.min(1, value / total) : 0;

  return (
    <div className="relative h-16 w-16 shrink-0">
      <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
        <circle cx="32" cy="32" r={radius} fill="none" strokeWidth="6" className="stroke-line" />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
          className="stroke-brand transition-[stroke-dashoffset]"
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-[11px] font-semibold tabular-nums text-ink">
        {value}/{total}
      </span>
    </div>
  );
}
