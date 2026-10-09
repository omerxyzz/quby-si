import { useCallback, useEffect, useState } from "react";
import { CalendarCheck, CheckCircle2, Flame, Plus, Trash2 } from "lucide-react";
import { api } from "../lib/api";
import { useI18n } from "../i18n";
import { useDataRefresh } from "../lib/refresh";
import type { HabitsResponse, Habit } from "../lib/types";
import { startOfWeek, addDays, toISO, WEEKDAYS_SHORT } from "../lib/date";
import { isoToday } from "../lib/today";
import { cn } from "../lib/utils";
import { PageHeader } from "../components/ui/PageHeader";
import { MetricCard } from "../components/ui/MetricCard";
import { HabitRow } from "../components/habits/HabitRow";
import { PrimaryButton } from "../components/ui/PrimaryButton";
import { SecondaryButton } from "../components/ui/SecondaryButton";
import { ModalVisual } from "../components/ui/ModalVisual";

const field =
  "h-10 w-full rounded-xl border border-line bg-surface px-3.5 text-sm outline-none transition focus:border-brand/60 focus:ring-4 focus:ring-brand/10";

const ICONS = [
  { id: "book", key: "habits.iBook" },
  { id: "plan", key: "habits.iPlan" },
  { id: "su", key: "habits.iWater" },
  { id: "tekrar", key: "habits.iRepeat" },
  { id: "yuruyus", key: "habits.iWalk" },
  { id: "check", key: "habits.iCheck" },
];
const COLORS = [
  { id: "brand", key: "habits.cPurple" },
  { id: "blue", key: "habits.cBlue" },
  { id: "success", key: "habits.cGreen" },
  { id: "yellow", key: "habits.cYellow" },
  { id: "coral", key: "habits.cCoral" },
] as const;

export function HabitsPage() {
  const { t } = useI18n();  const [data, setData] = useState<HabitsResponse | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState<Habit | null>(null);

  const load = useCallback(async () => {
    const res = await api.get<HabitsResponse>("/habits");
    setData(res);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const weekDates = Array.from({ length: 7 }, (_, i) =>
    toISO(addDays(startOfWeek(new Date()), i)),
  );

  const toggleDay = async (habitId: string, date: string) => {
    setData((current) =>
      current
        ? {
            ...current,
            habits: current.habits.map((h) =>
              h.id === habitId
                ? {
                    ...h,
                    days: h.days.includes(date)
                      ? h.days.filter((d) => d !== date)
                      : [...h.days, date],
                  }
                : h,
            ),
          }
        : current,
    );
    try {
      await api.post(`/habits/${habitId}/toggle`, { date });
    } catch {
      void load();
    }
  };

  const summary = data?.summary;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("page.habits.title")}
        subtitle={t("page.habits.subtitle")}
        action={
          <PrimaryButton size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            {t("habits.new")}
          </PrimaryButton>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          icon={CheckCircle2}
          tone="success"
          label={t("common.today")}
          value={`${summary?.todayDone ?? 0}/${summary?.total ?? 0}`}
          progress={summary && summary.total ? Math.round((summary.todayDone / summary.total) * 100) : 0}
          support={
            summary && summary.total - summary.todayDone > 0
              ? `t("habits.remaining", { n: summary.total - summary.todayDone })`
              : t("habits.allDone")
          }
        />
        <MetricCard
          icon={Flame}
          tone="yellow"
          label={t("habits.longest")}
          value={`${summary?.bestStreak ?? 0} ${t("habits.days")}`}
          support={t("habits.streakHint")}
        />
        <MetricCard
          icon={CalendarCheck}
          tone="blue"
          label={t("habits.doneCount")}
          value={String(summary?.totalCompleted ?? 0)}
          support={t("habits.total")}
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight text-ink">
              Bu haftanın rutini
            </h2>
            <p className="text-[13px] text-ink-soft">{t("habits.emptyHint")}</p>
          </div>
        </div>
        <div className="hidden justify-end gap-2 px-3 pb-1 pt-4 sm:flex">
          {weekDates.map((date, index) => (
            <span
              key={date}
              className={cn(
                "w-8 text-center text-[10.5px]",
                date === isoToday()
                  ? "font-semibold text-brand-ink"
                  : "font-medium text-ink-soft",
              )}
            >
              {WEEKDAYS_SHORT[index]}
            </span>
          ))}
          <span className="w-9 sm:w-8" />
        </div>
        {data && data.habits.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm font-semibold text-ink">{t("habits.empty")}</p>
            <p className="mt-1 text-[13px] text-ink-soft">
              Küçük bir adımla başla: her gün 5 dakika bile yeter.
            </p>
            <div className="mt-4">
              <PrimaryButton size="sm" onClick={() => setModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                İlk alışkanlığını ekle
              </PrimaryButton>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-line/60 px-3 pb-2">
            {data?.habits.map((habit) => (
              <div key={habit.id} className="relative">
                <HabitRow
                  habit={habit}
                  weekDates={weekDates}
                  today={isoToday()}
                  onToggleDay={(date) => void toggleDay(habit.id, date)}
                />
                <button
                  type="button"
                  aria-label={t("habits.deleteAria")}
                  onClick={() => setDeleting(habit)}
                  className="absolute right-1 top-2 hidden h-7 w-7 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-coral-soft hover:text-coral-ink sm:grid"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <HabitModal open={modalOpen} onClose={() => setModalOpen(false)} onSaved={() => void load()} />

      <ModalVisual
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Alışkanlığı sil"
        maxWidth="max-w-sm"
      >
        <p className="text-[13px] leading-relaxed text-ink-soft">
          “{deleting?.title}” alışkanlığını ve tüm geçmişini silmek istediğine emin misin?
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <SecondaryButton size="sm" onClick={() => setDeleting(null)}>
            Vazgeç
          </SecondaryButton>
          <button
            type="button"
            onClick={async () => {
              if (deleting) await api.del(`/habits/${deleting.id}`);
              setDeleting(null);
              await load();
            }}
            className="h-8 rounded-[10px] bg-coral px-3 text-[13px] font-medium text-white hover:bg-coral/90"
          >
            Sil
          </button>
        </div>
      </ModalVisual>
    </div>
  );
}

function HabitModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const [title, setTitle] = useState("");
  const [icon, setIcon] = useState("check");
  const [color, setColor] = useState<(typeof COLORS)[number]["id"]>("brand");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!title.trim()) {
      setError(t("habits.nameNeeded"));
      return;
    }
    setBusy(true);
    try {
      await api.post("/habits", { title: title.trim(), icon, color });
      setTitle("");
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("habits.addFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalVisual open={open} onClose={onClose} title={t("habits.new")}>
      <div className="space-y-4">
        {error && (
          <p className="rounded-xl bg-coral-soft px-3.5 py-2.5 text-[13px] text-coral-ink">{error}</p>
        )}
        <input
          aria-label={t("habits.placeholder")}
          className={field}
          placeholder={t("habits.placeholder")}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={150}
        />
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink">{t("habits.icon")}</p>
          <div className="flex flex-wrap gap-1.5">
            {ICONS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setIcon(item.id)}
                className={cn(
                  "rounded-xl border px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                  icon === item.id
                    ? "border-brand/50 bg-brand-soft text-brand-ink"
                    : "border-line bg-surface text-ink-soft hover:text-ink",
                )}
              >
                {t(item.key)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink">{t("habits.color")}</p>
          <div className="flex gap-2">
            {COLORS.map((item) => (
              <button
                key={item.id}
                type="button"
                title={t(item.key)}
                onClick={() => setColor(item.id)}
                className={cn(
                  "h-8 w-8 rounded-full transition-all",
                  {
                    brand: "bg-brand",
                    blue: "bg-accent-blue",
                    success: "bg-success",
                    yellow: "bg-accent-amber",
                    coral: "bg-coral",
                  }[item.id],
                  color === item.id ? "ring-2 ring-ink/40 ring-offset-2 ring-offset-surface" : "opacity-70 hover:opacity-100",
                )}
              />
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <SecondaryButton size="sm" onClick={onClose}>
            İptal
          </SecondaryButton>
          <PrimaryButton size="sm" onClick={() => void submit()} disabled={busy}>
            {busy ? "Ekleniyor…" : "Ekle"}
          </PrimaryButton>
        </div>
      </div>
    </ModalVisual>
  );
}
