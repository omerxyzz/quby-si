import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  Check,
  Clock,
  FileAudio,
  Loader2,
  Mic,
  Square,
  Trash2,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { api } from "../../lib/api";
import { notifyDataChanged } from "../../lib/refresh";
import { toWavFile } from "../../lib/wav";
import type { CategoryId, Priority } from "../../lib/types";
import { ModalVisual } from "../ui/ModalVisual";
import { PrimaryButton } from "../ui/PrimaryButton";
import { SecondaryButton } from "../ui/SecondaryButton";
import { CATEGORIES } from "../../data/categories";
import { useI18n } from "../../i18n";

type Phase = "record" | "busy" | "review" | "applying" | "done";

interface PlanItem {
  kind: "event" | "task";
  title: string;
  date: string;
  start: string | null;
  durationMin: number;
  category: CategoryId;
  priority: Priority;
  include: boolean;
  result?: "ok" | "error";
  error?: string;
}

interface VoicePlanResponse {
  transcript: string;
  items: Omit<PlanItem, "include">[];
  voice: { used: number; limit: number; remaining: number };
}

const CATEGORY_IDS: CategoryId[] = ["universite", "kisisel", "is", "projeler"];
const PRIORITY_IDS: Priority[] = ["yuksek", "orta", "dusuk"];
const PRIORITY_LABELS: Record<Priority, string> = {
  yuksek: "Yüksek",
  orta: "Orta",
  dusuk: "Düşük",
};

const field =
  "h-9 w-full rounded-lg border border-line bg-surface px-3 text-[13px] outline-none transition placeholder:text-ink-soft/70 focus:border-brand/60 focus:ring-2 focus:ring-brand/10";

const DATE_OK = /^\d{4}-\d{2}-\d{2}$/;
const TIME_OK = /^([01]\d|2[0-3]):[0-5]\d$/;

function addMinutes(start: string, minutes: number): string {
  const [h, m] = start.split(":").map(Number);
  const total = Math.min(23 * 60 + 59, h * 60 + m + Math.max(15, minutes));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** Ses ile Planla: kaydet/yükle → yazıya çevir → düzenle → onayla → takvime işle. */
export function VoicePlanModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const [phase, setPhase] = useState<Phase>("record");
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");
  const [items, setItems] = useState<PlanItem[]>([]);
  const [quota, setQuota] = useState<{ used: number; limit: number; remaining: number } | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setPhase("record");
    setRecording(false);
    setError(null);
    setTranscript("");
    setItems([]);
    setSeconds(0);
    api
      .get<{ voice: { used: number; limit: number; remaining: number } }>("/ai/status")
      .then((s) => setQuota(s.voice))
      .catch(() => setQuota(null));
  }, [open]);

  useEffect(() => {
    if (recording) {
      timerRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    } else if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [recording]);

  const stopTracks = () => {
    recorderRef.current?.stream.getTracks().forEach((t) => t.stop());
  };

  async function submitAudio(blob: Blob) {
    setPhase("busy");
    setError(null);
    try {
      const wav = await toWavFile(blob);
      const form = new FormData();
      form.append("file", wav);
      const res = await api.upload<VoicePlanResponse>("/ai/voice-plan", form);
      setTranscript(res.transcript);
      setItems(res.items.map((it) => ({ ...it, include: true })));
      setQuota(res.voice);
      setPhase("review");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("voice.parseFailed"));
      setPhase("record");
    }
  }

  async function startRecording() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { noiseSuppression: true, echoCancellation: true },
      });
      const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((m) =>
        MediaRecorder.isTypeSupported(m),
      );
      const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        stopTracks();
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size < 1000) {
          setError(t("voice.tooShort"));
          setPhase("record");
          return;
        }
        void submitAudio(blob);
      };
      recorderRef.current = recorder;
      setSeconds(0);
      recorder.start();
      setRecording(true);
    } catch {
      setError(t("voice.micDenied"));
    }
  }

  function stopRecording() {
    setRecording(false);
    recorderRef.current?.stop();
  }

  async function onPickFile(file: File) {
    if (file.size > 30 * 1024 * 1024) {
      setError(t("voice.tooLarge"));
      return;
    }
    await submitAudio(file);
  }

  function updateItem(idx: number, patch: Partial<PlanItem>) {
    setItems((cur) => cur.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  }

  async function confirmPlan() {
    const selected = items.filter((it) => it.include);
    for (const it of selected) {
      if (!it.title.trim() || !DATE_OK.test(it.date)) {
        setError(t("voice.needDate"));
        return;
      }
      if (it.kind === "event" && (!it.start || !TIME_OK.test(it.start))) {
        setError(t("voice.needTime"));
        return;
      }
    }
    if (!selected.length) {
      setError(t("voice.needOne"));
      return;
    }

    setPhase("applying");
    setError(null);
    const next: PlanItem[] = [...items];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it.include) continue;
      try {
        if (it.kind === "event") {
          const start = it.start ?? "09:00";
          await api.post("/events", {
            title: it.title.trim(),
            date: it.date,
            start,
            end: addMinutes(start, it.durationMin),
            category: it.category,
          });
        } else {
          await api.post("/tasks", {
            title: it.title.trim(),
            category: it.category,
            priority: it.priority,
            dueDate: it.date,
            dueTime: it.start && TIME_OK.test(it.start) ? it.start : null,
          });
        }
        next[i] = { ...it, result: "ok" };
      } catch (err) {
        next[i] = { ...it, result: "error", error: err instanceof Error ? err.message : t("voice.itemFailed") };
      }
      setItems([...next]);
    }
    setPhase("done");
    notifyDataChanged();
  }

  const okCount = items.filter((i) => i.include && i.result === "ok").length;
  const errCount = items.filter((i) => i.include && i.result === "error").length;

  return (
    <ModalVisual
      open={open}
      onClose={onClose}
      title="Ses ile Planla"
      maxWidth="max-w-lg"
    >
      {/* Günlük kota */}
      <div className="mb-3 flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2 text-[12px] text-ink-soft">
        <AudioLines className="h-3.5 w-3.5 shrink-0" />
        {quota
          ? quota.remaining === 0 ? t("voice.quotaTomorrow", { u: quota.remaining, l: quota.limit }) : t("voice.quota", { u: quota.remaining, l: quota.limit })
          : t("voice.quotaLoading")}
      </div>

      {/* 1) Kayıt / yükleme */}
      {(phase === "record" || phase === "busy") && (
        <div className="py-2">
          <p className="text-[13px] leading-relaxed text-ink-soft">
            Konuşarak planla: “Bugün öğlen 15'te spor yapacağım, akşam 22'de kitap okuyacağım,
            salı günü işe gideceğim.” Kaydı gönder, Quby SuperIntelligent yazıya çevirip plan
            önersin — <strong className="font-semibold text-ink">onayını almadan hiçbir şey işlemez.</strong>
          </p>

          <div className="mt-5 flex flex-col items-center gap-3">
            {phase === "busy" ? (
              <>
                <div className="grid h-20 w-20 place-items-center rounded-full bg-brand-soft">
                  <Loader2 className="h-8 w-8 animate-spin text-brand" />
                </div>
                <p className="text-[13px] font-medium text-ink-soft">
                  {t("voice.processing")}
                </p>
              </>
            ) : recording ? (
              <>
                <button
                  type="button"
                  onClick={stopRecording}
                  className="grid h-20 w-20 place-items-center rounded-full bg-coral text-white shadow-card transition-transform hover:scale-105"
                  aria-label={t("voice.stopHint")}
                >
                  <Square className="h-7 w-7 fill-current" />
                </button>
                <p className="flex items-center gap-2 text-[13px] font-medium text-ink">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-coral opacity-60" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-coral" />
                  </span>
                  {t("voice.recording")} {String(Math.floor(seconds / 60)).padStart(2, "0")}:
                  {String(seconds % 60).padStart(2, "0")}
                </p>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void startRecording()}
                className="grid h-20 w-20 place-items-center rounded-full bg-brand text-white shadow-card transition-transform hover:scale-105"
                aria-label={t("voice.startHint")}
              >
                <Mic className="h-8 w-8" />
              </button>
            )}
          </div>

          {phase === "record" && !recording && (
            <>
              <div className="my-4 flex items-center gap-3 text-[11px] uppercase tracking-wider text-ink-soft/70">
                <span className="h-px flex-1 bg-line" /> veya <span className="h-px flex-1 bg-line" />
              </div>
              <SecondaryButton
                className="w-full"
                onClick={() => fileInputRef.current?.click()}
                disabled={false}
              >
                <FileAudio className="h-4 w-4" /> {t("voice.pickFile")}
              </SecondaryButton>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) void onPickFile(f);
                }}
              />
            </>
          )}

          {error && (
            <p className="mt-4 rounded-xl bg-coral-soft px-3.5 py-2.5 text-[12.5px] text-coral-ink">
              {error}
            </p>
          )}
        </div>
      )}

      {/* 2) Onay / düzenleme */}
      {phase === "review" && (
        <div className="space-y-3">
          <div className="rounded-xl bg-surface-2 px-3.5 py-3">
            <p className="mb-1 text-[11px] font-medium uppercase tracking-wider text-ink-soft">
              {t("voice.transcriptTitle")}
            </p>
            <p className="text-[13px] leading-relaxed text-ink">“{transcript}”</p>
          </div>

          <p className="text-[12.5px] text-ink-soft">
            Aşağıdaki planı gözden geçir; istediğin yeri düzenleyebilir, maddeleri
            çıkarabilirsin. <strong className="font-semibold text-ink">{t("voice.confirm")}</strong>'dediğinde
            görev ve etkinliklerine işlenir.
          </p>

          <div className="max-h-[45vh] space-y-2.5 overflow-y-auto pr-1">
            {items.map((it, idx) => (
              <div
                key={idx}
                className={cn(
                  "rounded-xl border p-3 transition-colors",
                  it.include ? "border-line bg-surface" : "border-line/60 bg-surface-2/50 opacity-60",
                )}
              >
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateItem(idx, { include: !it.include })}
                    aria-label="Maddeyi dahil et/çıkar"
                    className={cn(
                      "grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors",
                      it.include
                        ? "border-brand bg-brand text-white"
                        : "border-line bg-surface text-transparent hover:border-brand/50",
                    )}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-[11px] font-medium uppercase tracking-wider text-ink-soft">
                    {it.kind === "event" ? t("voice.event") : t("voice.task2")}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateItem(idx, { kind: it.kind === "event" ? "task" : "event" })
                    }
                    className="rounded-md border border-line px-2 py-0.5 text-[11px] font-medium text-ink-soft transition-colors hover:border-brand/50 hover:text-ink"
                  >
                    {it.kind === "event" ? t("voice.toTask") : t("voice.toEvent")}
                  </button>
                  <div className="flex-1" />
                  <button
                    type="button"
                    onClick={() => setItems((cur) => cur.filter((_, i) => i !== idx))}
                    aria-label="Maddyi sil"
                    className="text-ink-soft/60 transition-colors hover:text-coral"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <input
                    value={it.title}
                    onChange={(e) => updateItem(idx, { title: e.target.value })}
                    placeholder={t("voice.titlePh")}
                    className={cn(field, "col-span-2")}
                  />
                  <input
                    type="date"
                    value={it.date}
                    onChange={(e) => updateItem(idx, { date: e.target.value })}
                    className={field}
                  />
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-ink-soft/60" />
                    <input
                      type="time"
                      value={it.start ?? ""}
                      onChange={(e) => updateItem(idx, { start: e.target.value || null })}
                      className={field}
                    />
                  </div>
                  {it.kind === "event" ? (
                    <label className="flex items-center gap-1.5 text-[11.5px] text-ink-soft">
                      Süre
                      <input
                        type="number"
                        min={15}
                        step={15}
                        value={it.durationMin}
                        onChange={(e) =>
                          updateItem(idx, { durationMin: Number(e.target.value) || 60 })
                        }
                        className={cn(field, "w-20 flex-1")}
                      />
                      dk
                    </label>
                  ) : (
                    <label className="flex items-center gap-1.5 text-[11.5px] text-ink-soft">
                      Öncelik
                      <select
                        value={it.priority}
                        onChange={(e) => updateItem(idx, { priority: e.target.value as Priority })}
                        className={cn(field, "flex-1")}
                      >
                        {PRIORITY_IDS.map((p) => (
                          <option key={p} value={p}>
                            {PRIORITY_LABELS[p]}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <label className="flex items-center gap-1.5 text-[11.5px] text-ink-soft">
                    Alan
                    <select
                      value={it.category}
                      onChange={(e) => updateItem(idx, { category: e.target.value as CategoryId })}
                      className={cn(field, "flex-1")}
                    >
                      {CATEGORY_IDS.map((c) => (
                        <option key={c} value={c}>
                          {CATEGORIES[c].label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            ))}
          </div>

          {error && (
            <p className="rounded-xl bg-coral-soft px-3.5 py-2.5 text-[12.5px] text-coral-ink">
              {error}
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <SecondaryButton className="flex-1" onClick={() => setPhase("record")} disabled={false}>
              {t("voice.newRecording")}
            </SecondaryButton>
            <PrimaryButton className="flex-1" onClick={() => void confirmPlan()}>
              <Check className="h-4 w-4" /> {t("voice.confirm")} ve işle
            </PrimaryButton>
          </div>
        </div>
      )}

      {/* 3) İşleniyor / bitti */}
      {(phase === "applying" || phase === "done") && (
        <div className="space-y-3 py-2">
          {phase === "applying" ? (
            <p className="flex items-center gap-2 text-[13px] font-medium text-ink-soft">
              <Loader2 className="h-4 w-4 animate-spin" /> {t("voice.applying")}
            </p>
          ) : (
            <div className="rounded-xl bg-success-soft px-4 py-3 text-[13px] text-success-ink">
              {okCount > 0 && (
                <p className="font-medium">{okCount} {t("voice.addedOk", { n: okCount })}</p>
              )}
              {errCount > 0 && (
                <p className="mt-1 text-coral-ink">
                  {errCount} madde işlenemedi (limit dolmuş olabilir):{" "}
                  {items
                    .filter((i) => i.result === "error")
                    .map((i) => i.title)
                    .join(", ")}
                </p>
              )}
            </div>
          )}
          {items
            .filter((i) => i.include)
            .map((it, i) => (
              <div
                key={i}
                className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-[12.5px]"
              >
                {it.result === "ok" ? (
                  <Check className="h-4 w-4 shrink-0 text-success" />
                ) : it.result === "error" ? (
                  <span className="text-coral">✕</span>
                ) : (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-ink-soft" />
                )}
                <span className="flex-1 truncate text-ink">{it.title}</span>
                <span className="shrink-0 text-ink-soft">
                  {it.kind === "event" ? t("voice.event") : t("voice.task2")} · {it.date}
                  {it.start ? ` ${it.start}` : ""}
                </span>
              </div>
            ))}
          {phase === "done" && (
            <PrimaryButton className="w-full" onClick={onClose}>
              {t("voice.okBtn")}
            </PrimaryButton>
          )}
        </div>
      )}
    </ModalVisual>
  );
}
