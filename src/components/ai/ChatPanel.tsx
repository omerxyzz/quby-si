import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot,
  CalendarDays,
  CheckCircle2,
  ListTodo,
  NotebookPen,
  Paperclip,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { api } from "../../lib/api";
import { useAuth } from "../../auth/AuthContext";
import { useI18n } from "../../i18n";
import { notifyDataChanged } from "../../lib/refresh";
import { track } from "../../lib/analytics";

interface ChatAction {
  type: "task" | "event" | "note";
  title: string;
  date: string | null;
  time: string | null;
  ok: boolean;
  error?: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  /** kullanıcının gönderdiği görsel (istemci tarafı önizleme URL'i) */
  previewUrl?: string;
  /** asistanın oluşturduğu görev/etkinlik/not kartları */
  actions?: ChatAction[];
}

interface AiStatus {
  assistant: string;
  credits: number;
  costs: { chat: number; chatImage: number; photoNote: number };
}

interface ChatResponse {
  reply: string;
  actions?: ChatAction[];
  credits: number;
  cost: number;
}

/** Sağ altta yüzen Quby SuperIntelligent sohbet paneli. */
export function ChatPanel() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [pendingImage, setPendingImage] = useState<File | null>(null);
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const storageKey = `qd_chat_${user?.id ?? "guest"}`;

  useEffect(() => {
    if (!open || status) return;
    void api
      .get<AiStatus>("/ai/status")
      .then(setStatus)
      .catch(() => undefined);
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setMessages(JSON.parse(saved) as ChatMessage[]);
    } catch {
      /* yok say */
    }
  }, [open, status, storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages.slice(-40)));
    } catch {
      /* yok say */
    }
  }, [messages, storageKey]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, busy, open]);

  const send = useCallback(async () => {
    const text = draft.trim();
    if ((!text && !pendingImage) || busy) return;
    setBusy(true);
    setError(null);

    const previewUrl = pendingImage ? URL.createObjectURL(pendingImage) : undefined;
    const history = [...messages, { role: "user" as const, content: text, previewUrl }];
    setMessages(history);
    setDraft("");
    const file = pendingImage;
    setPendingImage(null);

    try {
      const formData = new FormData();
      if (file) formData.append("file", file);
      formData.append(
        "messages",
        JSON.stringify(
          history.map((m) => ({ role: m.role, content: m.content })),
        ),
      );
      const res = await api.upload<ChatResponse>("/ai/chat", formData);
      setMessages((current) => [
        ...current,
        { role: "assistant", content: res.reply, actions: res.actions },
      ]);
      setStatus((current) => (current ? { ...current, credits: res.credits } : current));
      // Sohbet üzerinden görev/etkinlik/not eklendiyse sayfaları tazele.
      if (res.actions?.some((a) => a.ok)) notifyDataChanged();
    } catch (err) {
      const message = err instanceof Error ? err.message : t("ai.error");
      setError(message);
      setDraft(text); // kullanıcının yazısı kaybolmasın
    } finally {
      setBusy(false);
    }
  }, [draft, pendingImage, busy, messages, t]);

  const cost = pendingImage ? status?.costs.chatImage ?? 2 : status?.costs.chat ?? 1;
  const insufficient = status ? status.credits < cost : false;

  return (
    <>
      {/* Yüzen buton */}
      <button
        type="button"
        aria-label={t("ai.chat")}
        title={t("ai.chatTitle")}
        onClick={() => {
          if (!open) track("chat_open");
          setOpen((o) => !o);
        }}
        className={cn(
          "fixed bottom-20 right-5 z-40 flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-accent-blue p-3.5 text-white shadow-lift transition-transform hover:scale-105 lg:bottom-6 lg:right-6",
          open && "hidden",
        )}
      >
        <Sparkles className="h-6 w-6" />
        {status && (
          <span className="absolute -right-1 -top-1 rounded-full bg-yellow-soft px-1.5 py-0.5 text-[9.5px] font-bold tabular-nums text-yellow-ink shadow-card">
            {status.credits}
          </span>
        )}
      </button>

      {/* Panel */}
      {open && (
        <div className="qd-modal-in fixed bottom-0 right-0 z-50 flex h-[85dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-line bg-surface shadow-lift sm:bottom-4 sm:right-4 sm:h-[640px] sm:w-[400px] sm:rounded-2xl">
          {/* Başlık */}
          <div className="flex items-center gap-3 border-b border-line bg-gradient-to-r from-brand-soft/70 to-blue-soft/50 px-4 py-3">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand to-accent-blue text-white">
              <Bot className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-semibold text-ink">
                {t("ai.chatTitle")}
              </p>
              <p className="text-[11px] text-ink-soft">
                ⚡ {status?.credits ?? "…"} {t("ai.credits")}
              </p>
            </div>
            <button
              type="button"
              aria-label={t("ai.clear")}
              title={t("ai.clear")}
              onClick={() => setMessages([])}
              className="grid h-9 w-9 place-items-center rounded-[10px] text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label={t("common.close")}
              onClick={() => setOpen(false)}
              className="grid h-9 w-9 place-items-center rounded-[10px] text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Mesajlar */}
          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.length === 0 && (
              <div className="mt-8 text-center">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand-ink">
                  <Sparkles className="h-6 w-6" />
                </span>
                <p className="mt-3 text-[13px] font-semibold text-ink">{t("ai.chatTitle")}</p>
                <p className="mx-auto mt-1 max-w-[260px] text-[12px] leading-relaxed text-ink-soft">
                  {t("page.inbox.subtitle")}
                </p>
              </div>
            )}
            {messages.map((message, index) => (
              <div
                key={index}
                className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-line",
                    message.role === "user"
                      ? "bg-brand text-white"
                      : "bg-surface-2 text-ink",
                  )}
                >
                  {message.previewUrl && (
                    <img
                      src={message.previewUrl}
                      alt="ek"
                      className="mb-2 max-h-40 w-full rounded-xl object-cover"
                    />
                  )}
                  {message.content}
                  {!!message.actions?.length && (
                    <div className="mt-2 space-y-1.5">
                      {message.actions.map((action, i) => (
                        <div
                          key={i}
                          className={cn(
                            "flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-[12px]",
                            action.ok
                              ? "border-success/30 bg-success-soft text-success-ink"
                              : "border-coral/30 bg-coral-soft text-coral-ink",
                          )}
                        >
                          {action.ok ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <X className="h-3.5 w-3.5 shrink-0" />
                          )}
                          {action.type === "task" && <ListTodo className="h-3.5 w-3.5 shrink-0" />}
                          {action.type === "event" && <CalendarDays className="h-3.5 w-3.5 shrink-0" />}
                          {action.type === "note" && <NotebookPen className="h-3.5 w-3.5 shrink-0" />}
                          <span className="min-w-0 flex-1 truncate">
                            {action.ok
                              ? `${t(`ai.action.${action.type}`)} · ${action.title}`
                              : `${action.title} — ${action.error ?? "eklenemedi"}`}
                          </span>
                          {action.ok && action.date && (
                            <span className="shrink-0 tabular-nums opacity-80">
                              {action.date}
                              {action.time ? ` ${action.time}` : ""}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex justify-start">
                <div className="flex items-center gap-1.5 rounded-2xl bg-surface-2 px-4 py-3">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-soft" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-soft [animation-delay:120ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-soft [animation-delay:240ms]" />
                </div>
              </div>
            )}
          </div>

          {/* Girdi */}
          <div className="border-t border-line p-3">
            {error && (
              <p className="mb-2 rounded-xl bg-coral-soft px-3 py-2 text-[12px] leading-relaxed text-coral-ink">
                {error}
              </p>
            )}
            {pendingImage && (
              <div className="mb-2 flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2 text-[12px] text-ink">
                <Paperclip className="h-3.5 w-3.5" />
                <span className="min-w-0 flex-1 truncate">{pendingImage.name}</span>
                <button
                  type="button"
                  aria-label={t("common.close")}
                  onClick={() => setPendingImage(null)}
                  className="text-ink-soft hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <div className="flex items-end gap-2">
              <button
                type="button"
                aria-label={t("ai.attach")}
                title={t("ai.attach")}
                onClick={() => fileRef.current?.click()}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
              >
                <Paperclip className="h-[18px] w-[18px]" />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setPendingImage(file);
                  e.target.value = "";
                }}
              />
              <textarea
                rows={1}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void send();
                  }
                }}
                placeholder={t("ai.placeholder")}
                className="max-h-28 min-h-10 flex-1 resize-none rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[13px] outline-none transition placeholder:text-ink-soft/70 focus:border-brand/60 focus:ring-4 focus:ring-brand/10"
              />
              <button
                type="button"
                aria-label={t("ai.send")}
                onClick={() => void send()}
                disabled={busy || insufficient || (!draft.trim() && !pendingImage)}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand text-white transition-colors hover:bg-brand-strong disabled:opacity-50"
              >
                <Send className="h-[18px] w-[18px]" />
              </button>
            </div>
            <p
              className={cn(
                "mt-1.5 text-center text-[10.5px]",
                insufficient ? "text-coral-ink" : "text-ink-soft",
              )}
            >
              {insufficient
                ? t("ai.noCredits", { n: cost, c: status?.credits ?? 0 })
                : t("ai.costHint", { n: cost, c: status?.credits ?? 0 })}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
