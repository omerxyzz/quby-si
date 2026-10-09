import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarPlus, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../lib/utils";
import {
  addDays,
  addMonths,
  formatDayMonth,
  formatFullDate,
  isSameDay,
  parseISO,
  toISO,
  WEEKDAYS_LONG,
} from "../lib/date";
import { api } from "../lib/api";
import { useDataRefresh } from "../lib/refresh";
import { timelineRange } from "../lib/timeline";
import { useI18n } from "../i18n";
import type { CalEvent } from "../lib/types";
import { CATEGORIES, SPACES } from "../data/categories";
import { isoToday } from "../lib/today";
import { PageHeader } from "../components/ui/PageHeader";
import { Segmented } from "../components/ui/Segmented";
import { WeeklyCalendar } from "../components/calendar/WeeklyCalendar";
import { MonthlyCalendar } from "../components/calendar/MonthlyCalendar";
import { MiniCalendar } from "../components/calendar/MiniCalendar";
import { DayTimeline } from "../components/calendar/DayTimeline";
import { EmptyState } from "../components/ui/EmptyState";
import { SecondaryButton } from "../components/ui/SecondaryButton";
import { EventModal } from "../components/calendar/EventModal";

type CalendarView = "gun" | "hafta" | "ay";

function minutesNow(): number {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

export function CalendarPage() {
  const { t } = useI18n();
  const [view, setView] = useState<CalendarView>("hafta");
  const [date, setDate] = useState<Date>(() => new Date());
  const [events, setEvents] = useState<CalEvent[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>("tumu");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalEvent | null>(null);
  const [modalDefaults, setModalDefaults] = useState<{ date?: string; start?: string }>({});

  const load = useCallback(async () => {
    const from = toISO(addDays(date, -45));
    const to = toISO(addDays(date, 45));
    const res = await api.get<{ events: CalEvent[] }>(
      `/events?from=${from}&to=${to}`,
    );
    setEvents(res.events);
  }, [date]);

  useEffect(() => {
    void load();
  }, [load]);

  const visibleEvents = useMemo(
    () =>
      categoryFilter === "tumu"
        ? events
        : events.filter((e) => e.category === categoryFilter),
    [events, categoryFilter],
  );

  const isoDate = toISO(date);
  const dayEvents = visibleEvents.filter((e) => e.date === isoDate);

  const label = useMemo(() => {
    if (view === "gun") {
      return `${formatFullDate(date)} · ${WEEKDAYS_LONG[(date.getDay() + 6) % 7]}`;
    }
    if (view === "hafta") {
      const weekStart = addDays(date, -((date.getDay() + 6) % 7));
      const weekEnd = addDays(weekStart, 6);
      return `${formatDayMonth(weekStart)} – ${formatDayMonth(weekEnd)}, ${weekEnd.getFullYear()}`;
    }
    return `${formatFullDate(date).split(" ").slice(1).join(" ")}`;
  }, [view, date]);

  const step = (direction: 1 | -1) => {
    if (view === "gun") setDate((d) => addDays(d, direction));
    else if (view === "hafta") setDate((d) => addDays(d, 7 * direction));
    else setDate((d) => addMonths(d, direction));
  };

  const openNew = (defaultDate?: string, defaultStart?: string) => {
    setEditingEvent(null);
    setModalDefaults({ date: defaultDate ?? isoDate, start: defaultStart });
    setModalOpen(true);
  };
  const openEdit = (event: CalEvent) => {
    setEditingEvent(event);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t("page.calendar.title")} subtitle="Zamanını gör, gününü planla." />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex overflow-hidden rounded-xl border border-line bg-surface shadow-card">
            <button
              type="button"
              aria-label={t("calendar.prevPeriod")}
              onClick={() => step(-1)}
              className="grid h-9 w-9 place-items-center text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setDate(new Date())}
              className="grid h-9 place-items-center border-x border-line px-3.5 text-[13px] font-medium text-ink transition-colors hover:bg-surface-2"
            >
              {t("common.today")}
            </button>
            <button
              type="button"
              aria-label={t("calendar.nextPeriod")}
              onClick={() => step(1)}
              className="grid h-9 w-9 place-items-center text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <h2 className="text-[15px] font-semibold tracking-tight text-ink">{label}</h2>
        </div>

        <div className="flex items-center gap-2.5">
          <SecondaryButton size="sm" onClick={() => openNew()}>
            + Etkinlik
          </SecondaryButton>
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: "gun", label: t("calendar.day") },
              { value: "hafta", label: t("calendar.week") },
              { value: "ay", label: t("calendar.month") },
            ]}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          {/* Masaüstü */}
          <div className="hidden md:block">
            {view === "hafta" && (
              <WeeklyCalendar
                cursor={date}
                events={visibleEvents}
                selected={date}
                onSelectDay={setDate}
                onOpenEvent={openEdit}
                nowMinutes={isoDate === isoToday() ? minutesNow() : undefined}
                onCreateAt={(dayIso, hour) => openNew(dayIso, `${String(hour).padStart(2, "0")}:00`)}
              />
            )}
            {view === "ay" && (
              <MonthlyCalendar
                year={date.getFullYear()}
                month={date.getMonth()}
                events={visibleEvents}
                selected={date}
                onSelectDay={setDate}
                onOpenEvent={openEdit}
                onCreateAt={(dayIso) => openNew(dayIso)}
              />
            )}
            {view === "gun" && (
              <DayViewCard
                dateLabel={WEEKDAYS_LONG[(date.getDay() + 6) % 7]}
                fullLabel={formatFullDate(date)}
                isToday={isoDate === isoToday()}
                events={dayEvents}
                onOpenEvent={openEdit}
                onCreate={() => openNew()}
                nowMinutes={isoDate === isoToday() ? minutesNow() : undefined}
              />
            )}
          </div>

          {/* Mobil: okunabilir tek gün görünümü */}
          <div className="md:hidden">
            {view === "ay" ? (
              <MonthlyCalendar
                year={date.getFullYear()}
                month={date.getMonth()}
                events={visibleEvents}
                selected={date}
                onSelectDay={setDate}
                onOpenEvent={openEdit}
                onCreateAt={(dayIso) => openNew(dayIso)}
              />
            ) : (
              <DayViewCard
                dateLabel={WEEKDAYS_LONG[(date.getDay() + 6) % 7]}
                fullLabel={formatFullDate(date)}
                isToday={isoDate === isoToday()}
                events={dayEvents}
                onOpenEvent={openEdit}
                onCreate={() => openNew()}
                nowMinutes={isoDate === isoToday() ? minutesNow() : undefined}
              />
            )}
          </div>
        </div>

        {/* Yan panel */}
        <aside className="min-w-0 space-y-6">
          <section className="rounded-2xl border border-line bg-surface p-4 shadow-card">
            <MiniCalendar
              year={date.getFullYear()}
              month={date.getMonth()}
              events={visibleEvents}
              selected={date}
              onSelectDay={setDate}
            />
          </section>

          <section className="rounded-2xl border border-line bg-surface p-4 shadow-card">
            <h3 className="mb-2 px-1 text-[13px] font-semibold text-ink">{t("calendar.categories")}</h3>
            <div className="space-y-0.5">
              <FilterRow
                label={t("common.all")}
                active={categoryFilter === "tumu"}
                dot="bg-ink"
                count={events.length}
                onClick={() => setCategoryFilter("tumu")}
              />
              {SPACES.map((space) => (
                <FilterRow
                  key={space.id}
                  label={t(`cat.${space.id}`)}
                  dot={CATEGORIES[space.id].dot}
                  count={events.filter((e) => e.category === space.id).length}
                  active={categoryFilter === space.id}
                  onClick={() => setCategoryFilter(space.id)}
                />
              ))}
            </div>
          </section>
        </aside>
      </div>

      <EventModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => void load()}
        event={editingEvent}
        defaultDate={modalDefaults.date}
        defaultStart={modalDefaults.start}
      />
    </div>
  );
}

function DayViewCard({
  dateLabel,
  fullLabel,
  isToday,
  events,
  onOpenEvent,
  onCreate,
  nowMinutes,
}: {
  dateLabel: string;
  fullLabel: string;
  isToday: boolean;
  events: CalEvent[];
  onOpenEvent: (event: CalEvent) => void;
  onCreate: () => void;
  nowMinutes?: number;
}) {
  const { t } = useI18n();
  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h3 className="text-[15px] font-semibold tracking-tight text-ink">{dateLabel}</h3>
          <p className="text-[13px] text-ink-soft">
            {fullLabel}
            {events.length > 0 && ` · ${events.length} etkinlik`}
          </p>
        </div>
        {isToday && (
          <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-medium text-brand-ink">
            Bugün
          </span>
        )}
      </div>

      <div className="px-4 py-5 sm:px-5">
        {events.length > 0 ? (
          <DayTimeline events={events} {...timelineRange(events)} nowMinutes={nowMinutes} onOpenEvent={onOpenEvent} />
        ) : (
          <EmptyState
            icon={CalendarPlus}
            title={t("calendar.emptyTitle")}
            description={t("calendar.emptyDesc")}
            action={
              <SecondaryButton size="sm" onClick={onCreate}>
                {t("calendar.addEvent")}
              </SecondaryButton>
            }
            className="border-none bg-transparent py-8"
          />
        )}
      </div>
    </section>
  );
}

function FilterRow({
  label,
  dot,
  count,
  active = false,
  onClick,
}: {
  label: string;
  dot: string;
  count: number;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-9 w-full items-center gap-2.5 rounded-[10px] px-3 text-sm transition-colors",
        active
          ? "bg-brand-soft font-medium text-brand-ink"
          : "text-ink-soft hover:bg-surface-2 hover:text-ink",
      )}
    >
      <span className={cn("h-2 w-2 shrink-0 rounded-full", dot)} />
      <span className="flex-1 text-left font-medium">{label}</span>
      <span className="text-[11px] tabular-nums">{count}</span>
    </button>
  );
}
