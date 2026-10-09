import { useEffect, useState, type FormEvent } from "react";
import { CalendarDays, Clock } from "lucide-react";
import { cn } from "../../lib/utils";
import { api } from "../../lib/api";
import { notifyDataChanged } from "../../lib/refresh";
import type { Task, CategoryId, Priority } from "../../lib/types";
import { ModalVisual } from "../ui/ModalVisual";
import { PrimaryButton } from "../ui/PrimaryButton";
import { SecondaryButton } from "../ui/SecondaryButton";
import { CATEGORIES } from "../../data/categories";
import { isoToday } from "../../lib/today";
import { useI18n } from "../../i18n";

const CATEGORY_IDS: CategoryId[] = ["universite", "kisisel", "is", "projeler"];
const PRIORITIES: { id: Priority; key: string; dot: string }[] = [
  { id: "yuksek", key: "tasks.prio.high", dot: "bg-coral" },
  { id: "orta", key: "tasks.prio.medium", dot: "bg-accent-amber" },
  { id: "dusuk", key: "tasks.prio.low", dot: "bg-ink-soft/50" },
];

const field =
  "h-10 w-full rounded-xl border border-line bg-surface px-3.5 text-sm outline-none transition placeholder:text-ink-soft/70 focus:border-brand/60 focus:ring-4 focus:ring-brand/10";

/** Görev oluşturma/düzenleme formu — mode'a göre POST veya PATCH yapar. */
export function TaskFormModal({
  open,
  onClose,
  onSaved,
  task,
  defaultDate,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  task?: Task | null;
  defaultDate?: string;
}) {
  const { t } = useI18n();
  const editing = Boolean(task);
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [category, setCategory] = useState<CategoryId>("universite");
  const [priority, setPriority] = useState<Priority>("orta");
  const [date, setDate] = useState(isoToday());
  const [time, setTime] = useState("17:00");
  const [hasDate, setHasDate] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle(task?.title ?? "");
    setNotes(task?.notes ?? "");
    setCategory(task?.category ?? "universite");
    setPriority(task?.priority ?? "orta");
    setDate(task?.dueDate ?? defaultDate ?? isoToday());
    setTime(task?.dueTime ?? "17:00");
    setHasDate(task ? Boolean(task.dueDate) : true);
    setError(null);
  }, [open, task, defaultDate]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      setError("Görev adı gerekli.");
      return;
    }
    setBusy(true);
    setError(null);
    const body = {
      title: title.trim(),
      notes: notes.trim() || null,
      category,
      priority,
      dueDate: hasDate ? date : null,
      dueTime: hasDate ? time || null : null,
    };
    try {
      if (editing && task) {
        await api.patch(`/tasks/${task.id}`, body);
      } else {
        await api.post("/tasks", body);
      }
      onSaved();
      notifyDataChanged();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kaydedilemedi.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalVisual
      open={open}
      onClose={onClose}
      title={editing ? t("form.editTask") : t("form.newTask")}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {error && (
          <p className="rounded-xl bg-coral-soft px-3.5 py-2.5 text-[13px] text-coral-ink">
            {error}
          </p>
        )}
        <div>
          <label htmlFor="task-title" className="mb-1.5 block text-[13px] font-medium text-ink">
            Görev adı
          </label>
          <input
            id="task-title"
            className={field}
            placeholder={t("form.titlePh")}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={180}
          />
        </div>

        <div>
          <label htmlFor="task-notes" className="mb-1.5 block text-[13px] font-medium text-ink">
            Not <span className="font-normal text-ink-soft">(isteğe bağlı)</span>
          </label>
          <textarea
            id="task-notes"
            rows={2}
            className={cn(field, "h-auto resize-none py-2.5")}
            placeholder="Ayrıntı…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={4000}
          />
        </div>

        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink">{t("form.category")}</p>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_IDS.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setCategory(id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium transition-all",
                  CATEGORIES[id].chip,
                  category === id
                    ? "ring-2 ring-brand/40 ring-offset-1 ring-offset-surface"
                    : "opacity-60 hover:opacity-100",
                )}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", CATEGORIES[id].dot)} />
                {CATEGORIES[id].label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-[auto_1fr_1fr] items-end gap-3">
          <label className="flex h-10 items-center gap-2 pb-0 text-[13px] text-ink-soft">
            <input
              type="checkbox"
              checked={hasDate}
              onChange={(e) => setHasDate(e.target.checked)}
              className="h-4 w-4 accent-[#7567f8]"
            />
            Tarih
          </label>
          <div className={cn(!hasDate && "pointer-events-none opacity-40")}>
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
              <input
                type="date"
                aria-label="Tarih"
                className={cn(field, "pl-9")}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>
          <div className={cn(!hasDate && "pointer-events-none opacity-40")}>
            <div className="relative">
              <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
              <input
                type="time"
                aria-label="Saat"
                className={cn(field, "pl-9")}
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-[13px] font-medium text-ink">{t("form.priority")}</p>
          <div className="flex gap-1.5">
            {PRIORITIES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPriority(p.id)}
                className={cn(
                  "inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-[12.5px] font-medium transition-colors",
                  priority === p.id
                    ? "border-brand/50 bg-brand-soft text-brand-ink"
                    : "border-line bg-surface text-ink-soft hover:text-ink",
                )}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", p.dot)} />
                {t(p.key)}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <SecondaryButton size="sm" type="button" onClick={onClose}>
            İptal
          </SecondaryButton>
          <PrimaryButton size="sm" type="submit" disabled={busy}>
            {busy ? "Kaydediliyor…" : editing ? "Güncelle" : "Görevi oluştur"}
          </PrimaryButton>
        </div>
      </form>
    </ModalVisual>
  );
}
