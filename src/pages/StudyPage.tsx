import { useCallback, useEffect, useState } from "react";
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Plus,
  Timer,
  Trash2,
} from "lucide-react";
import { cn } from "../lib/utils";
import { api } from "../lib/api";
import { useI18n } from "../i18n";
import { useDataRefresh } from "../lib/refresh";
import type { StudyOverview, Subject } from "../lib/types";
import { WEEKDAYS_SHORT, parseISO } from "../lib/date";
import { isoToday } from "../lib/today";
import { PageHeader } from "../components/ui/PageHeader";
import { MetricCard } from "../components/ui/MetricCard";
import { ProgressBar } from "../components/ui/ProgressBar";
import { PrimaryButton } from "../components/ui/PrimaryButton";
import { SecondaryButton } from "../components/ui/SecondaryButton";
import { ModalVisual } from "../components/ui/ModalVisual";
import { TONE_BAR, TONE_CHIP } from "../components/ui/tone";

const SUBJECT_TONES = ["brand", "blue", "success", "yellow", "coral"] as const;
type SubjectTone = (typeof SUBJECT_TONES)[number];

const field =
  "h-10 w-full rounded-xl border border-line bg-surface px-3.5 text-sm outline-none transition focus:border-brand/60 focus:ring-4 focus:ring-brand/10";

function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} dk`;
  if (m === 0) return `${h} sa`;
  return `${h} sa ${m} dk`;
}

function daysUntil(iso: string): number {
  const diff = parseISO(iso).getTime() - parseISO(isoToday()).getTime();
  return Math.round(diff / 86400000);
}

export function StudyPage() {
  const { t } = useI18n();  const [data, setData] = useState<StudyOverview | null>(null);
  const [subjectModal, setSubjectModal] = useState(false);
  const [examModal, setExamModal] = useState(false);
  const [sessionSubject, setSessionSubject] = useState<Subject | null>(null);

  const load = useCallback(async () => {
    const res = await api.get<StudyOverview>("/study/overview");
    setData(res);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const nextExam = data?.exams[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("page.study.title")}
        subtitle={t("page.study.subtitle")}
        action={
          <div className="flex gap-2">
            <SecondaryButton size="sm" onClick={() => setExamModal(true)}>
              + Sınav
            </SecondaryButton>
            <PrimaryButton size="sm" onClick={() => setSubjectModal(true)}>
              <Plus className="h-3.5 w-3.5" />
              Ders ekle
            </PrimaryButton>
          </div>
        }
      />

      {/* Genel bakış */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          icon={Clock}
          tone="brand"
          label={t("study.thisWeek")}
          value={formatDuration(data?.weeklyMinutes ?? 0)}
          support={`${data?.sessionsDone ?? 0} oturum tamamlandı`}
        />
        <MetricCard
          icon={CheckCircle2}
          tone="success"
          label={t("study.sessionDone")}
          value={String(data?.sessionsDone ?? 0)}
          progress={data ? Math.round((data.sessionsDone / data.goalSessions) * 100) : 0}
          support={`Haftalık hedef: ${data?.goalSessions ?? 8} oturum`}
        />
        <MetricCard
          icon={CalendarClock}
          tone={nextExam && daysUntil(nextExam.exam_date) <= 3 ? "coral" : "yellow"}
          label={t("study.examSoon")}
          value={nextExam ? `${daysUntil(nextExam.exam_date)} gün` : "—"}
          support={nextExam ? `${nextExam.title} · ${nextExam.exam_date}` : t("study.noExams")}
        />
      </div>

      {/* Dersler */}
      <section>
        <h2 className="mb-3 px-1 text-[15px] font-semibold tracking-tight text-ink">
          Derslerim
        </h2>
        {data && data.subjects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-10 text-center">
            <p className="text-sm font-semibold text-ink">{t("study.emptySubjects")}</p>
            <p className="mt-1 text-[13px] text-ink-soft">
              İlk dersini ekle, çalışma hedefini belirle.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {data?.subjects.map((subject, index) => (
              <SubjectCard
                key={subject.id}
                subject={subject}
                tone={SUBJECT_TONES[index % SUBJECT_TONES.length]}
                onLogSession={() => setSessionSubject(subject)}
                onDeleted={() => void load()}
              />
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* Sınavlar */}
        <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-[15px] font-semibold tracking-tight text-ink">
              {t("study.examSoon")}lar
            </h2>
            <p className="text-[13px] text-ink-soft">{t("study.emptyHint")}</p>
          </div>
          {data && data.exams.length > 0 ? (
            <ul className="divide-y divide-line/60 px-2 py-1.5">
              {data.exams.map((exam) => {
                const days = daysUntil(exam.exam_date);
                return (
                  <li
                    key={exam.id}
                    className="flex items-center gap-4 rounded-xl px-3 py-3.5 transition-colors hover:bg-surface-2/60"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-brand-soft text-brand-ink">
                      <CalendarClock className="h-[18px] w-[18px]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{exam.title}</p>
                      <p className="text-[11.5px] tabular-nums text-ink-soft">{exam.exam_date}</p>
                    </div>
                    <span
                      className={cn(
                        "h-fit shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium",
                        days <= 3
                          ? "bg-coral-soft text-coral-ink"
                          : "bg-yellow-soft text-yellow-ink",
                      )}
                    >
                      {days} gün kaldı
                    </span>
                    <button
                      type="button"
                      aria-label="Sınavı sil"
                      onClick={async () => {
                        await api.del(`/study/exams/${exam.id}`);
                        await load();
                      }}
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] text-ink-soft transition-colors hover:bg-coral-soft hover:text-coral-ink"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-5 py-8 text-center text-[13px] text-ink-soft">
              {t("study.examSoon")} yok. Rahat bir nefes al.
            </p>
          )}
        </section>

        {/* Haftalık program */}
        <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-[15px] font-semibold tracking-tight text-ink">
              Haftalık çalışma programı
            </h2>
            <p className="text-[13px] text-ink-soft">
              Ders eklerken seçtiğin haftalık oturumlar
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 p-4 sm:grid-cols-4 lg:grid-cols-7">
            {Array.from({ length: 7 }, (_, weekday) => {
              const dayBlocks = (data?.subjects ?? []).flatMap((subject) =>
                subject.blocks
                  .filter((b) => b.weekday === weekday)
                  .map((b) => ({ ...b, subject: subject.name })),
              );
              const isToday = (new Date().getDay() + 6) % 7 === weekday;
              return (
                <div
                  key={weekday}
                  className={cn(
                    "min-w-0 rounded-xl border p-2.5",
                    dayBlocks.length === 0 ? "border-dashed border-line" : "border-line bg-surface-2/40",
                    isToday && "ring-1 ring-brand/40",
                  )}
                >
                  <p className="flex items-baseline justify-between text-[11px]">
                    <span className="font-semibold text-ink">{WEEKDAYS_SHORT[weekday]}</span>
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {dayBlocks.map((block, i) => (
                      <div
                        key={`${block.subject}-${i}`}
                        className="rounded-lg bg-brand-soft px-2 py-1.5 text-brand-ink"
                      >
                        <p className="truncate text-[11.5px] font-semibold leading-4">
                          {block.subject}
                        </p>
                        <p className="text-[10px] tabular-nums opacity-80">
                          {block.start}–{block.end}
                        </p>
                      </div>
                    ))}
                    {dayBlocks.length === 0 && (
                      <p className="py-2 text-center text-[10.5px] text-ink-soft">Boş</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <SubjectModal
        open={subjectModal}
        onClose={() => setSubjectModal(false)}
        onSaved={() => void load()}
      />
      <ExamModal
        open={examModal}
        onClose={() => setExamModal(false)}
        onSaved={() => void load()}
      />
      <SessionModal
        subject={sessionSubject}
        onClose={() => setSessionSubject(null)}
        onSaved={() => {
          setSessionSubject(null);
          void load();
        }}
      />
    </div>
  );
}

function SubjectCard({
  subject,
  tone,
  onLogSession,
  onDeleted,
}: {
  subject: Subject;
  tone: SubjectTone;
  onLogSession: () => void;
  onDeleted: () => void;
}) {
  const { t } = useI18n();
  const progress = subject.weeklyGoalMin
    ? Math.min(100, Math.round((subject.minutesThisWeek / subject.weeklyGoalMin) * 100))
    : 0;
  const nextBlock = subject.blocks[0];

  return (
    <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <span
          className={cn(
            "grid h-9 w-9 place-items-center rounded-[10px]",
            TONE_CHIP[tone],
          )}
        >
          <Clock className="h-[18px] w-[18px]" />
        </span>
        <button
          type="button"
          aria-label={t("study.deleteAria")}
          onClick={async () => {
            await api.del(`/study/subjects/${subject.id}`);
            onDeleted();
          }}
          className="grid h-8 w-8 place-items-center rounded-[10px] text-ink-soft transition-colors hover:bg-coral-soft hover:text-coral-ink"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      <h3 className="mt-1 text-[15px] font-semibold text-ink">{subject.name}</h3>
      <p className="mt-0.5 text-xs text-ink-soft">
        Bu hafta {formatDuration(subject.minutesThisWeek)} / {formatDuration(subject.weeklyGoalMin)}
      </p>
      <div className="mt-3.5">
        <ProgressBar value={progress} color={TONE_BAR[tone]} />
        <p className="mt-1.5 text-[11px] text-ink-soft">Haftalık hedefin %{progress}'i tamamlandı</p>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-[10.5px] text-ink-soft">
          {nextBlock
            ? `Haftalık oturum: ${WEEKDAYS_SHORT[nextBlock.weekday]} ${nextBlock.start}`
            : t("study.noSession")}
        </span>
        <button
          type="button"
          onClick={onLogSession}
          className="inline-flex items-center gap-1 rounded-lg bg-brand-soft px-2 py-1 text-[11px] font-medium text-brand-ink transition-colors hover:bg-brand-soft/70"
        >
          <Timer className="h-3 w-3" />
          Oturum
        </button>
      </div>
    </div>
  );
}

function SubjectModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [goalHours, setGoalHours] = useState("2");
  const [weekday, setWeekday] = useState("0");
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("10:30");
  const [withBlock, setWithBlock] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!name.trim()) {
      setError(t("study.nameNeeded"));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.post("/study/subjects", {
        name: name.trim(),
        weeklyGoalMin: Math.max(1, Math.round(Number(goalHours) * 60)) || 120,
        block: withBlock ? { weekday: Number(weekday), start, end } : null,
      });
      setName("");
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("study.addFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalVisual open={open} onClose={onClose} title={t("study.newSubject")}>
      <div className="space-y-4">
        {error && (
          <p className="rounded-xl bg-coral-soft px-3.5 py-2.5 text-[13px] text-coral-ink">{error}</p>
        )}
        <input
          aria-label={t("study.nameAria")}
          className={field}
          placeholder={t("study.namePh")}
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
        />
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium text-ink">
            Haftalık hedef (saat)
          </span>
          <input
            aria-label={t("study.hoursAria")}
            type="number"
            min={0.25}
            max={50}
            step={0.25}
            className={field}
            value={goalHours}
            onChange={(e) => setGoalHours(e.target.value)}
          />
        </label>
        <label className="flex items-center gap-2 text-[13px] text-ink">
          <input
            type="checkbox"
            checked={withBlock}
            onChange={(e) => setWithBlock(e.target.checked)}
            className="h-4 w-4 accent-[#7567f8]"
          />
          Haftalık oturum ekle
        </label>
        {withBlock && (
          <div className="grid grid-cols-3 gap-3">
            <select
              aria-label={t("study.dayAria")}
              className={field}
              value={weekday}
              onChange={(e) => setWeekday(e.target.value)}
            >
              {WEEKDAYS_SHORT.map((label, index) => (
                <option key={label} value={index}>
                  {label}
                </option>
              ))}
            </select>
            <input
              aria-label={t("study.startAria")}
              type="time"
              className={field}
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
            <input
              aria-label={t("study.endAria")}
              type="time"
              className={field}
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </div>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <SecondaryButton size="sm" onClick={onClose}>
            İptal
          </SecondaryButton>
          <PrimaryButton size="sm" onClick={() => void submit()} disabled={busy}>
            {busy ? t("study.adding") : t("study.addSubject")}
          </PrimaryButton>
        </div>
      </div>
    </ModalVisual>
  );
}

function ExamModal({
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
  const [date, setDate] = useState(isoToday());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!title.trim() || !date) {
      setError(t("study.examNeeded"));
      return;
    }
    setBusy(true);
    try {
      await api.post("/study/exams", { title: title.trim(), examDate: date });
      setTitle("");
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("study.addFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalVisual open={open} onClose={onClose} title={t("study.newExam")}>
      <div className="space-y-4">
        {error && (
          <p className="rounded-xl bg-coral-soft px-3.5 py-2.5 text-[13px] text-coral-ink">{error}</p>
        )}
        <input
          aria-label={t("study.examNameAria")}
          className={field}
          placeholder={t("study.examPh")}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={150}
        />
        <input
          aria-label={t("study.examDateAria")}
          type="date"
          className={field}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <div className="flex justify-end gap-2 pt-1">
          <SecondaryButton size="sm" onClick={onClose}>
            İptal
          </SecondaryButton>
          <PrimaryButton size="sm" onClick={() => void submit()} disabled={busy}>
            {busy ? t("study.adding") : t("study.addExam")}
          </PrimaryButton>
        </div>
      </div>
    </ModalVisual>
  );
}

function SessionModal({
  subject,
  onClose,
  onSaved,
}: {
  subject: Subject | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useI18n();
  const [minutes, setMinutes] = useState("30");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!subject) return null;

  const submit = async () => {
    const value = Number(minutes);
    if (!Number.isFinite(value) || value < 1) {
      setError(t("study.invalidDuration"));
      return;
    }
    setBusy(true);
    try {
      await api.post("/study/sessions", {
        subjectId: subject.id,
        date: isoToday(),
        minutes: Math.round(value),
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("study.saveFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalVisual open onClose={onClose} title={`${subject.name} — oturum kaydet`}>
      <div className="space-y-4">
        {error && (
          <p className="rounded-xl bg-coral-soft px-3.5 py-2.5 text-[13px] text-coral-ink">{error}</p>
        )}
        <div className="flex gap-1.5">
          {[15, 30, 45, 60, 90].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setMinutes(String(preset))}
              className={cn(
                "flex-1 rounded-xl border px-2 py-2 text-[12.5px] font-medium transition-colors",
                Number(minutes) === preset
                  ? "border-brand/50 bg-brand-soft text-brand-ink"
                  : "border-line bg-surface text-ink-soft hover:text-ink",
              )}
            >
              {preset} dk
            </button>
          ))}
        </div>
        <label className="block">
          <span className="mb-1.5 block text-[13px] font-medium text-ink">
            Süre (dakika)
          </span>
          <input
            aria-label={t("study.durationAria")}
            type="number"
            min={1}
            max={600}
            className={field}
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </label>
        <div className="flex justify-end gap-2 pt-1">
          <SecondaryButton size="sm" onClick={onClose}>
            İptal
          </SecondaryButton>
          <PrimaryButton size="sm" onClick={() => void submit()} disabled={busy}>
            {busy ? t("common.saving") : t("common.save")}
          </PrimaryButton>
        </div>
      </div>
    </ModalVisual>
  );
}
