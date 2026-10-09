import { useCallback, useEffect, useRef, useState } from "react";
import {
  FileText,
  Inbox as InboxIcon,
  Paperclip,
  Trash2,
} from "lucide-react";
import { cn } from "../lib/utils";
import { api } from "../lib/api";
import type { InboxItem } from "../lib/types";
import { useI18n } from "../i18n";
import { PageHeader } from "../components/ui/PageHeader";
import { IconButton } from "../components/ui/IconButton";
import { PrimaryButton } from "../components/ui/PrimaryButton";
import { EmptyState } from "../components/ui/EmptyState";
import { ModalVisual } from "../components/ui/ModalVisual";
import {
  AttachmentViewer,
  openAttachment,
} from "../components/attachments/AttachmentViewer";

const SOURCE_META = {
  yazili: "bg-brand-soft text-brand-ink",
  foto: "bg-blue-soft text-blue-ink",
  fikir: "bg-yellow-soft text-yellow-ink",
} as const;

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso.includes("T") ? iso : `${iso}Z`).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "şimdi";
  if (minutes < 60) return `${minutes} dk önce`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} saat önce`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "dün";
  return `${days} gün önce`;
}

export function InboxPage() {
  const { t } = useI18n();
  const [items, setItems] = useState<InboxItem[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [convertItem, setConvertItem] = useState<InboxItem | null>(null);
  const [viewer, setViewer] = useState<{ id: string; mime: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const res = await api.get<{ items: InboxItem[] }>("/inbox");
    setItems(res.items);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const saveText = async () => {
    const content = draft.trim();
    if (!content) return;
    setBusy(true);
    setError(null);
    try {
      await api.post("/inbox", { content, source: "yazili" });
      setDraft("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Eklenemedi.");
    } finally {
      setBusy(false);
    }
  };

  const uploadFile = async (file: File) => {
    setBusy(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("content", draft.trim() || file.name || "Ek dosya");
      await api.upload("/inbox", formData);
      setDraft("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Yüklenemedi.");
    } finally {
      setBusy(false);
    }
  };

  const openAttachmentItem = (item: InboxItem) => {
    if (!item.attachment) return;
    if (item.attachment.mime === "application/pdf") {
      openAttachment(item.attachment.mime, item.attachment.id);
    } else {
      setViewer({ id: item.attachment.id, mime: item.attachment.mime });
    }
  };

  const convert = async () => {
    if (!convertItem) return;
    setBusy(true);
    try {
      await api.post(`/inbox/${convertItem.id}/convert`, { category: "kisisel" });
      setConvertItem(null);
      await load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("page.inbox.title")}
        subtitle={t("page.inbox.subtitle")}
      />

      {/* Not Al */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
        <div className="mb-3 flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-brand-soft text-brand-ink">
            <FileText className="h-4 w-4" />
          </span>
          <h2 className="text-[15px] font-semibold tracking-tight text-ink">
            {t("inbox.takeNote")}
          </h2>
        </div>
        <textarea
          rows={3}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t("inbox.placeholder")}
          maxLength={1000}
          className="w-full resize-none rounded-xl border border-line bg-surface px-3.5 py-3 text-sm leading-relaxed outline-none transition placeholder:text-ink-soft/70 focus:border-brand/60 focus:ring-4 focus:ring-brand/10"
        />
        {error && <p className="mt-2 text-[13px] text-coral-ink">{error}</p>}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <IconButton
            aria-label={t("inbox.attach")}
            title={t("inbox.attach")}
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
          >
            <Paperclip className="h-[18px] w-[18px]" />
          </IconButton>
          {/* Mobilde tarayıcı kamera/galeri/dosya seçeneklerini sunar; masaüstünde dosya seçici açar */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void uploadFile(file);
              e.target.value = "";
            }}
          />
          <PrimaryButton size="sm" onClick={() => void saveText()} disabled={busy || !draft.trim()}>
            {busy ? t("common.saving") : t("inbox.save")}
          </PrimaryButton>
        </div>
      </section>

      {/* Yakalananlar */}
      <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="text-[15px] font-semibold tracking-tight text-ink">
            {t("inbox.captured")}
          </h2>
          <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium tabular-nums text-ink-soft">
            {items.length}
          </span>
        </div>
        {items.length === 0 ? (
          <EmptyState
            icon={InboxIcon}
            title={t("inbox.takeNote")}
            description={t("page.inbox.subtitle")}
            className="rounded-none border-none"
          />
        ) : (
          <ul className="divide-y divide-line/60">
            {items.map((item) => (
              <li key={item.id} className="flex gap-3 px-4 py-3.5 transition-colors hover:bg-surface-2/50">
                {item.attachment ? (
                  item.attachment.mime === "application/pdf" ? (
                    <button
                      type="button"
                      onClick={() => openAttachmentItem(item)}
                      title="PDF'i aç"
                      className="grid h-12 w-12 shrink-0 place-items-center rounded-[10px] bg-coral-soft text-coral-ink"
                    >
                      <FileText className="h-5 w-5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openAttachmentItem(item)}
                      className="h-12 w-12 shrink-0 overflow-hidden rounded-[10px] border border-line"
                    >
                      <img
                        src={`/api/attachments/${item.attachment.id}`}
                        alt={item.content}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  )
                ) : (
                  <span
                    className={cn(
                      "grid h-9 w-9 shrink-0 place-items-center rounded-[10px] text-[13px] font-semibold",
                      SOURCE_META[item.source],
                    )}
                  >
                    {item.content.trim().charAt(0).toLocaleUpperCase("tr")}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "text-sm font-medium leading-snug text-ink",
                      item.attachment && "cursor-pointer hover:underline",
                    )}
                    onClick={() => openAttachmentItem(item)}
                  >
                    {item.content}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-ink-soft">
                    <span>{timeAgo(item.createdAt)}</span>
                    {item.attachment && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{item.attachment.mime === "application/pdf" ? "PDF" : t("inbox.photoNote")}</span>
                      </>
                    )}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10.5px] font-medium",
                      item.status === "gorev"
                        ? "bg-success-soft text-success-ink"
                        : "bg-surface-2 text-ink-soft",
                    )}
                  >
                    {item.status === "gorev" ? "✓" : ""}
                  </span>
                  <div className="flex items-center gap-1">
                    {item.status !== "gorev" && (
                      <button
                        type="button"
                        title={t("inbox.convert")}
                        onClick={() => setConvertItem(item)}
                        className="rounded-lg px-2 py-1 text-[11px] font-medium text-brand-ink transition-colors hover:bg-brand-soft"
                      >
                        {t("inbox.convert")}
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={t("common.delete")}
                      onClick={async () => {
                        await api.del(`/inbox/${item.id}`);
                        await load();
                      }}
                      className="grid h-7 w-7 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-coral-soft hover:text-coral-ink"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ModalVisual
        open={Boolean(convertItem)}
        onClose={() => setConvertItem(null)}
        title={t("inbox.convert")}
        maxWidth="max-w-sm"
      >
        <p className="text-[13px] leading-relaxed text-ink-soft">“{convertItem?.content}”</p>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConvertItem(null)}
            className="h-8 rounded-[10px] border border-line bg-surface px-3 text-[13px] font-medium text-ink hover:bg-surface-2"
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void convert()}
            className="h-8 rounded-[10px] bg-brand px-3 text-[13px] font-medium text-white hover:bg-brand-strong disabled:opacity-60"
          >
            {busy ? t("common.saving") : t("inbox.convert")}
          </button>
        </div>
      </ModalVisual>

      <AttachmentViewer attachment={viewer} onClose={() => setViewer(null)} />
    </div>
  );
}
