import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  FileText,
  Image as ImageIcon,
  Layers,
  Loader2,
  Play,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { cn } from "../lib/utils";
import { api } from "../lib/api";
import { track } from "../lib/analytics";
import { useI18n } from "../i18n";
import { PageHeader } from "../components/ui/PageHeader";
import { SecondaryButton } from "../components/ui/SecondaryButton";

interface Quota {
  used: number;
  limit: number;
  remaining: number;
}

interface Deck {
  id: string;
  title: string;
  sourceKind: string;
  createdAt: string;
  count: number;
}

interface CardItem {
  id: string;
  front: string;
  back: string;
}

/** Çalışma Kartları: PDF/fotoğraf yükle → AI'dan minik flash kartlar. */
export function CardsPage() {
  const { t } = useI18n();
  const [decks, setDecks] = useState<Deck[]>([]);
  const [quota, setQuota] = useState<Quota | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [openDeck, setOpenDeck] = useState<{ deck: Deck; items: CardItem[] } | null>(null);
  const [studyOpen, setStudyOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ decks: Deck[]; quota: Quota }>("/cards");
      setDecks(res.decks);
      setQuota(res.quota);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kartlar yüklenemedi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function generate(file: File) {
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      await api.upload("/cards/generate", form);
      track("cards_generate");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kartlar oluşturulamadı.");
    } finally {
      setBusy(false);
    }
  }

  async function openDeckDetail(deck: Deck) {
    try {
      const res = await api.get<{ deck: Deck; items: CardItem[] }>(`/cards/${deck.id}`);
      setOpenDeck({ deck: res.deck, items: res.items });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Deste açılamadı.");
    }
  }

  async function deleteDeck(id: string) {
    await api.del(`/cards/${id}`);
    setOpenDeck(null);
    void load();
  }

  const quotaLabel = quota
    ? quota.limit >= 1_000_000
      ? t("cards.unlimited", { n: quota.used })
      : t("cards.quota", { used: quota.used, total: quota.limit })
    : "…";

  /* ---------- Deste detayı ---------- */
  if (openDeck) {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label={t("cards.backBtn")}
              onClick={() => setOpenDeck(null)}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-line text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-[20px] font-semibold tracking-tight text-ink">
                {openDeck.deck.title}
              </h1>
              <p className="text-[12.5px] text-ink-soft">
                {openDeck.items.length} {t("cards.cards")} · {openDeck.deck.createdAt.slice(0, 10)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <SecondaryButton onClick={() => setStudyOpen(true)} disabled={false}>
              <Play className="h-4 w-4" /> {t("cards.study")}
            </SecondaryButton>
            <button
              type="button"
              aria-label={t("common.delete")}
              onClick={() => void deleteDeck(openDeck.deck.id)}
              className="grid h-9 w-9 place-items-center rounded-[10px] text-ink-soft transition-colors hover:bg-coral-soft hover:text-coral-ink"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <p className="text-[12.5px] text-ink-soft">{t("cards.flipHint")}</p>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {openDeck.items.map((item, i) => (
            <FlipCard key={item.id} front={item.front} back={item.back} index={i} />
          ))}
        </div>

        {studyOpen && (
          <StudyOverlay
            title={openDeck.deck.title}
            items={openDeck.items}
            onClose={() => setStudyOpen(false)}
          />
        )}
      </div>
    );
  }

  /* ---------- Ana görünüm ---------- */
  return (
    <div className="space-y-6">
      <PageHeader
        title={t("page.cards.title")}
        subtitle={t("page.cards.subtitle")}
        action={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1.5 text-[12px] font-medium text-brand-ink">
            <Layers className="h-3.5 w-3.5" /> {quotaLabel}
          </span>
        }
      />

      {/* Yükleme alanı */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f && !busy) void generate(f);
        }}
        className={cn(
          "rounded-2xl border-2 border-dashed border-line bg-surface p-6 text-center transition-colors",
          !busy && "hover:border-brand/50",
        )}
      >
        <input
          ref={fileRef}
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void generate(f);
          }}
        />
        {busy ? (
          <div className="flex flex-col items-center gap-3 py-6">
            <Loader2 className="h-8 w-8 animate-spin text-brand" />
            <p className="text-[13.5px] font-medium text-ink">{t("cards.generating")}</p>
            <p className="text-[12px] text-ink-soft">{t("cards.generatingHint")}</p>
          </div>
        ) : (
          <button type="button" onClick={() => fileRef.current?.click()} className="w-full">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-brand to-accent-blue text-white shadow-card">
              <Upload className="h-5 w-5" />
            </span>
            <p className="mt-3 text-[14px] font-semibold text-ink">{t("cards.uploadTitle")}</p>
            <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-ink-soft">
              {t("cards.uploadHint")}
            </p>
          </button>
        )}
      </div>

      {error && (
        <p className="rounded-xl bg-coral-soft px-3.5 py-2.5 text-[12.5px] text-coral-ink">{error}</p>
      )}

      {/* Desteler */}
      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-surface-2" />
          ))}
        </div>
      ) : decks.length === 0 ? (
        <p className="py-10 text-center text-[13px] text-ink-soft">{t("cards.empty")}</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {decks.map((deck) => (
            <button
              key={deck.id}
              type="button"
              onClick={() => void openDeckDetail(deck)}
              className="group relative overflow-hidden rounded-2xl border border-line bg-surface p-4 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-brand/40"
            >
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand-ink">
                {deck.sourceKind === "pdf" ? <FileText className="h-4.5 w-4.5" /> : <ImageIcon className="h-4.5 w-4.5" />}
              </span>
              <p className="mt-2.5 line-clamp-2 text-[13.5px] font-semibold leading-snug text-ink">
                {deck.title}
              </p>
              <p className="mt-1 text-[11.5px] text-ink-soft">
                {deck.count} {t("cards.cards")} · {deck.createdAt.slice(0, 10)}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Tıklayınca önü/arkasına çevrilen minik çalışma kartı. */
function FlipCard({ front, back, index }: { front: string; back: string; index: number }) {
  const { t } = useI18n();
  const [flipped, setFlipped] = useState(false);
  return (
    <button
      type="button"
      onClick={() => setFlipped((f) => !f)}
      className={cn("qd-flip h-36 w-full text-left", flipped && "flipped")}
      aria-label={t("cards.flip")}
    >
      <div className="qd-flip-inner">
        <div className="qd-flip-face flex flex-col rounded-2xl border border-line bg-surface p-3.5 shadow-card">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-ink/70">
            #{index + 1} · {t("cards.front")}
          </span>
          <span className="mt-1.5 line-clamp-4 flex-1 overflow-hidden text-[12.5px] font-medium leading-snug text-ink">
            {front}
          </span>
        </div>
        <div className="qd-flip-face qd-flip-back flex flex-col rounded-2xl border border-brand/30 bg-brand-soft/60 p-3.5 shadow-card">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-ink/70">
            {t("cards.back")}
          </span>
          <span className="mt-1.5 line-clamp-4 flex-1 overflow-hidden text-[12px] leading-snug text-brand-ink">
            {back}
          </span>
        </div>
      </div>
    </button>
  );
}

/** Tek kartlık çalışma modu: çevir, ilerle, tekrar et. */
function StudyOverlay({ title, items, onClose }: { title: string; items: CardItem[]; onClose: () => void }) {
  const { t } = useI18n();
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [round, setRound] = useState(1);

  const next = () => {
    setFlipped(false);
    if (idx + 1 >= items.length) {
      setIdx(0);
      setRound((r) => r + 1);
    } else {
      setIdx((i) => i + 1);
    }
  };
  const prev = () => {
    setFlipped(false);
    setIdx((i) => (i - 1 + items.length) % items.length);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === " ") {
        e.preventDefault();
        setFlipped((f) => !f);
      }
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, items.length]);

  const card = items[idx];

  return (
    <div className="qd-fade-in fixed inset-0 z-50 flex flex-col bg-canvas/97 backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-line px-4 py-3 md:px-8">
        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold text-ink">{title}</p>
          <p className="text-[11.5px] text-ink-soft">
            {t("cards.studyRound", { round })} · {idx + 1}/{items.length}
          </p>
        </div>
        <button
          type="button"
          aria-label={t("common.close")}
          onClick={onClose}
          className="grid h-9 w-9 place-items-center rounded-[10px] text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <X className="h-[18px] w-[18px]" />
        </button>
      </div>

      <div className="flex flex-1 items-center justify-center p-4">
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className={cn("qd-flip h-[320px] w-full max-w-xl", flipped && "flipped")}
          aria-label={t("cards.flip")}
        >
          <div className="qd-flip-inner">
            <div className="qd-flip-face flex flex-col items-center justify-center rounded-3xl border border-line bg-surface p-8 text-center shadow-lift">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider text-brand-ink/60">
                {t("cards.front")}
              </span>
              <span className="mt-4 text-[19px] font-semibold leading-snug text-ink">{card.front}</span>
              <span className="mt-6 text-[11px] text-ink-soft">{t("cards.tapFlip")}</span>
            </div>
            <div className="qd-flip-face qd-flip-back flex flex-col items-center justify-center rounded-3xl border border-brand/30 bg-gradient-to-br from-brand-soft to-blue-soft p-8 text-center shadow-lift">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider text-brand-ink/60">
                {t("cards.back")}
              </span>
              <span className="mt-4 text-[16px] font-medium leading-relaxed text-brand-ink">{card.back}</span>
              <span className="mt-6 text-[11px] text-brand-ink/60">{t("cards.tapFlip")}</span>
            </div>
          </div>
        </button>
      </div>

      <div className="flex items-center justify-center gap-3 border-t border-line px-4 py-4">
        <button
          type="button"
          aria-label={t("cards.prev")}
          onClick={prev}
          className="grid h-10 w-10 place-items-center rounded-xl border border-line text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="h-1.5 w-40 overflow-hidden rounded-full bg-surface-2">
          <div
            className="h-full rounded-full bg-brand transition-all"
            style={{ width: `${((idx + 1) / items.length) * 100}%` }}
          />
        </div>
        <button
          type="button"
          aria-label={t("cards.next")}
          onClick={next}
          className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-white transition-colors hover:bg-brand/90"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
        <button
          type="button"
          aria-label={t("cards.prev")}
          title={t("cards.studyRestart")}
          onClick={() => {
            setIdx(0);
            setFlipped(false);
            setRound(1);
          }}
          className="grid h-10 w-10 place-items-center rounded-xl border border-line text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
