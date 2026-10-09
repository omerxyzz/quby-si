import { useEffect, useState, type FormEvent } from "react";
import { api } from "../../lib/api";
import { notifyDataChanged } from "../../lib/refresh";
import type { CalEvent, CategoryId } from "../../lib/types";
import { cn } from "../../lib/utils";
import { CATEGORIES } from "../../data/categories";
import { ModalVisual } from "../ui/ModalVisual";
import { PrimaryButton } from "../ui/PrimaryButton";
import { useI18n } from "../../i18n";
import { SecondaryButton } from "../ui/SecondaryButton";

const CATEGORY_IDS: CategoryId[] = ["universite", "kisisel", "is", "projeler"];

const field =
  "h-10 w-full rounded-xl border border-line bg-surface px-3.5 text-sm outline-none transition focus:border-brand/60 focus:ring-4 focus:ring-brand/10";

/** Etkinlik oluşturma/düzenleme — tıklanan gün/saat ile önceden doldurulabilir. */
export function EventModal({
  open,
  onClose,
  onSaved,
  event,
  defaultDate,
  defaultStart,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  event?: CalEvent | null;
  defaultDate?: string;
  defaultStart?: string;
}) {
  const { t } = useI18n();
  const editing = Boolean(event);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<CategoryId>("universite");
  const [date, setDate] = useState(defaultDate ?? "");
  const [start, setStart] = useState("09:00");
  const [end, setEnd] = useState("10:00");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle(event?.title ?? "");
    setCategory(event?.category ?? "universite");
    setDate(event?.date ?? defaultDate ?? "");
    setStart(event?.start ?? defaultStart ?? "09:00");
    if (event) {
      setEnd(event.end);
    } else {
      const [h, m] = (defaultStart ?? "09:00").split(":").map(Number);
      setEnd(`${String(Math.min(23, h + 1)).padStart(2, "0")}:${m}`);
    }
    setError(null);
  }, [open, event, defaultDate, defaultStart]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) {
      setError("Başlık ve tarih gerekli.");
      return;
    }
    if (end <= start) {
      setError("Bitiş saati başlangıçtan sonra olmalı.");
      return;
    }
    setBusy(true);
    setError(null);
    const body = { title: title.trim(), date, start, end, category };
    try {
      if (editing && event) {
        await api.patch(`/events/${event.id}`, body);
      } else {
        await api.post("/events", body);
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

  const onDelete = editing && event ? async () => {
    setBusy(true);
    try {
      await api.del(`/events/${event.id}`);
      onSaved();
      notifyDataChanged();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Silinemedi.");
    } finally {
      setBusy(false);
    }
  } : undefined;

  return (
    <ModalVisual
      open={open}
      onClose={onClose}
      title={editing ? t("form.editEvent") : t("form.newEvent")}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {error && (
          <p className="rounded-xl bg-coral-soft px-3.5 py-2.5 text-[13px] text-coral-ink">
            {error}
          </p>
        )}
        <div>
          <label htmlFor="event-title" className="mb-1.5 block text-[13px] font-medium text-ink">
            {t("form.eventName")}
          </label>
          <input
            id="event-title"
            className={field}
            placeholder={t("form.eventPh")}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={180}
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

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label htmlFor="event-date" className="mb-1.5 block text-[13px] font-medium text-ink">
              Tarih
            </label>
            <input
              id="event-date"
              type="date"
              className={field}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="event-start" className="mb-1.5 block text-[13px] font-medium text-ink">
              {t("form.start")}
            </label>
            <input
              id="event-start"
              type="time"
              className={field}
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="event-end" className="mb-1.5 block text-[13px] font-medium text-ink">
              {t("form.end")}
            </label>
            <input
              id="event-end"
              type="time"
              className={field}
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          {onDelete ? (
            <SecondaryButton
              size="sm"
              type="button"
              className="text-coral-ink hover:border-coral/40 hover:bg-coral-soft"
              onClick={onDelete}
              disabled={busy}
            >
              Sil
            </SecondaryButton>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <SecondaryButton size="sm" type="button" onClick={onClose}>
              İptal
            </SecondaryButton>
            <PrimaryButton size="sm" type="submit" disabled={busy}>
              {busy ? "Kaydediliyor…" : editing ? "Güncelle" : "Etkinliği ekle"}
            </PrimaryButton>
          </div>
        </div>
      </form>
    </ModalVisual>
  );
}
