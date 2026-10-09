import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Camera, LayoutGrid, List, Maximize2, Plus, Search, Trash2, X } from "lucide-react";
import { cn } from "../lib/utils";
import { api } from "../lib/api";
import { useDataRefresh } from "../lib/refresh";
import { track } from "../lib/analytics";
import { useI18n } from "../i18n";
import type { Note, CategoryId } from "../lib/types";
import { PageHeader } from "../components/ui/PageHeader";
import { PrimaryButton } from "../components/ui/PrimaryButton";
import { SecondaryButton } from "../components/ui/SecondaryButton";
import { DropdownVisual } from "../components/ui/DropdownVisual";
import { ModalVisual } from "../components/ui/ModalVisual";
import { NoteCard } from "../components/notes/NoteCard";

interface AiStatus {
  credits: number;
  costs: { photoNote: number };
}

export function NotesPage() {
  const { t } = useI18n();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("tumu");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [aiStatus, setAiStatus] = useState<AiStatus | null>(null);
  const [photoModal, setPhotoModal] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMsg, setPhotoMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ notes: Note[] }>("/notes");
      setNotes(res.notes);
      setSelectedId((current) =>
        current && res.notes.some((n) => n.id === current) ? current : (res.notes[0]?.id ?? null),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    void api.get<AiStatus>("/ai/status").then(setAiStatus).catch(() => undefined);
  }, [load]);

  const createNoteFromPhoto = async () => {
    if (!photoFile || photoBusy) return;
    setPhotoBusy(true);
    setPhotoMsg(null);
    try {
      const formData = new FormData();
      formData.append("file", photoFile);
      const res = await api.upload<{ note: Note; credits: number }>(
        "/ai/photo-note",
        formData,
      );
      setAiStatus((current) => (current ? { ...current, credits: res.credits } : current));
      setPhotoMsg({ ok: true, text: t("notes.photoNoteCreated") });
      await load();
      setSelectedId(res.note.id);
      setTimeout(() => {
        setPhotoModal(false);
        setPhotoFile(null);
        setPhotoMsg(null);
      }, 1400);
    } catch (err) {
      setPhotoMsg({ ok: false, text: err instanceof Error ? err.message : t("ai.error") });
    } finally {
      setPhotoBusy(false);
    }
  };

  const filtered = useMemo(() => {
    let list = notes;
    if (categoryFilter !== "tumu") list = list.filter((n) => n.category === categoryFilter);
    if (search.trim()) {
      const q = search.trim().toLocaleLowerCase("tr");
      list = list.filter(
        (n) =>
          n.title.toLocaleLowerCase("tr").includes(q) ||
          n.content.toLocaleLowerCase("tr").includes(q),
      );
    }
    return list;
  }, [notes, search, categoryFilter]);

  const selected = notes.find((n) => n.id === selectedId) ?? null;

  const createNote = async () => {
    const res = await api.post<{ note: Note }>("/notes", {
      title: t("notes.new"),
      content: "",
    });
    await load();
    setSelectedId(res.note.id);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("page.notes.title")}
        subtitle={t("page.notes.subtitle")}
        action={
          <div className="flex gap-2">
            <SecondaryButton size="sm" onClick={() => setPhotoModal(true)}>
              <Camera className="h-3.5 w-3.5" />
              {t("notes.photoNote")}
            </SecondaryButton>
            <PrimaryButton onClick={() => void createNote()}>
              <Plus className="h-4 w-4" />
              {t("notes.new")}
            </PrimaryButton>
          </div>
        }
      />

      {/* Araç çubuğu */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-0 flex-1 md:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
          <input
            aria-label={t("notes.searchPlaceholder")}
            placeholder={t("notes.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-sm outline-none transition placeholder:text-ink-soft/70 focus:border-brand/60 focus:ring-4 focus:ring-brand/10"
          />
        </div>
        <DropdownVisual
          label={t("notes.category")}
          value={categoryFilter}
          onChange={setCategoryFilter}
          options={[
            { value: "tumu", label: "Tümü" },
            { value: "universite", label: "Üniversite" },
            { value: "kisisel", label: "Kişisel" },
            { value: "is", label: "İş" },
            { value: "projeler", label: "Projeler" },
          ]}
        />
        <div className="ml-auto hidden items-center gap-0.5 rounded-xl border border-line bg-surface p-0.5 sm:inline-flex">
          <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-surface-2 text-ink shadow-card">
            <LayoutGrid className="h-4 w-4" />
          </span>
          <span className="grid h-8 w-8 place-items-center rounded-[10px] text-ink-soft">
            <List className="h-4 w-4" />
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-40 animate-pulse rounded-2xl bg-surface-2" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-14 text-center">
              <p className="text-sm font-semibold text-ink">{t("notes.notFound")}</p>
              <p className="mt-1 text-[13px] text-ink-soft">
                Yeni bir not oluşturarak başla.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {filtered.map((note) => (
                <div
                  key={note.id}
                  onClick={() => setSelectedId(note.id)}
                  className={
                    selectedId === note.id ? "rounded-2xl ring-2 ring-brand/50" : undefined
                  }
                >
                  <NoteCard note={note} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Düzenleyici */}
        <aside className="min-w-0">
          {selected ? (
            <NoteEditor key={selected.id} note={selected} onSaved={() => void load()} />
          ) : (
            <div className="rounded-2xl border border-dashed border-line bg-surface/60 px-6 py-10 text-center">
              <p className="text-[13px] text-ink-soft">
                {t("notes.clickHint")}
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* Fotoğraftan not (AI) */}
      <ModalVisual
        open={photoModal}
        onClose={() => {
          setPhotoModal(false);
          setPhotoFile(null);
          setPhotoMsg(null);
        }}
        title={t("notes.photoNoteTitle")}
      >
        <p className="text-[13px] leading-relaxed text-ink-soft">{t("notes.photoNoteDesc")}</p>
        <div className="mt-4">
          <input
            ref={photoInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) setPhotoFile(file);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            className="flex w-full items-center gap-3 rounded-xl border-2 border-dashed border-line bg-surface px-4 py-4 text-left transition-colors hover:border-brand/50"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-soft text-blue-ink">
              <Camera className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-ink">
                {photoFile ? photoFile.name : t("notes.photoNotePick")}
              </span>
              <span className="block text-[11px] text-ink-soft">{t("notes.pickHint")}</span>
            </span>
          </button>
        </div>
        <p className="mt-3 rounded-xl bg-yellow-soft/70 px-3.5 py-2.5 text-[12px] leading-relaxed text-yellow-ink">
          ⚡ {t("notes.photoNoteCost", {
            n: aiStatus?.costs.photoNote ?? 3,
            c: aiStatus?.credits ?? "…",
          })}
        </p>
        {photoMsg && (
          <p
            className={cn(
              "mt-2 text-[12.5px]",
              photoMsg.ok ? "text-success-ink" : "text-coral-ink",
            )}
          >
            {photoMsg.text}
          </p>
        )}
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setPhotoModal(false);
              setPhotoFile(null);
              setPhotoMsg(null);
            }}
            className="h-9 rounded-[10px] border border-line bg-surface px-4 text-[13px] font-medium text-ink hover:bg-surface-2"
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            disabled={
              !photoFile ||
              photoBusy ||
              (aiStatus ? aiStatus.credits < (aiStatus.costs.photoNote ?? 3) : false)
            }
            onClick={() => void createNoteFromPhoto()}
            className="h-9 rounded-[10px] bg-brand px-4 text-[13px] font-medium text-white transition-colors hover:bg-brand-strong disabled:opacity-50"
          >
            {photoBusy ? t("ai.thinking") : t("notes.photoNoteConfirm")}
          </button>
        </div>
      </ModalVisual>
    </div>
  );
}

function NoteEditor({ note, onSaved }: { note: Note; onSaved: () => void }) {
  const { t } = useI18n();
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [category, setCategory] = useState<CategoryId | null>(note.category);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await api.patch(`/notes/${note.id}`, {
        title: title.trim() || t("notes.untitled"),
        content,
        category,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 1600);
      onSaved();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card xl:sticky xl:top-20">
      <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
        <span className="px-1 text-[11px] font-medium text-ink-soft">
          {t("notes.updatedAt")}: {note.updatedAt.slice(0, 10)}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label={t("notes.fullscreenShow")}
            title={t("notes.fullscreenShow")}
            onClick={() => setFullscreen(true)}
            className="grid h-8 w-8 place-items-center rounded-[10px] text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label={t("notes.deleteAria")}
            title={t("notes.deleteAria")}
            onClick={async () => {
              await api.del(`/notes/${note.id}`);
              onSaved();
            }}
            className="grid h-8 w-8 place-items-center rounded-[10px] text-ink-soft transition-colors hover:bg-coral-soft hover:text-coral-ink"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          <PrimaryButton size="sm" onClick={() => void save()} disabled={busy}>
            {busy ? t("common.saving") : saved ? t("common.saved") : t("common.save")}
          </PrimaryButton>
        </div>
      </div>

      <div className="p-5">
        <input
          aria-label="Not başlığı"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={150}
          className="w-full bg-transparent text-lg font-semibold tracking-tight text-ink outline-none"
        />
        <textarea
          aria-label="Not içeriği"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={12}
          placeholder="Yazmaya başla…"
          className="mt-3 w-full resize-none bg-transparent text-[13.5px] leading-relaxed text-ink outline-none placeholder:text-ink-soft/60"
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {(Object.keys({
            universite: "Üniversite",
            kisisel: "Kişisel",
            is: "İş",
            projeler: "Projeler",
          }) as CategoryId[]).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setCategory(category === id ? null : id)}
              className={
                category === id
                  ? "rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-medium text-brand-ink"
                  : "rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-ink-soft transition-colors hover:text-ink"
              }
            >
              {t(`cat.${id}`)}
            </button>
          ))}
        </div>
      </div>

      {fullscreen && (
        <NoteFullscreen
          title={title.trim() || t("notes.untitled")}
          content={content}
          category={category}
          updatedAt={note.updatedAt}
          onClose={() => setFullscreen(false)}
        />
      )}
    </div>
  );
}

/** Notu tam sayfa, okumaya odaklı görünümde gösterir. */
function NoteFullscreen({
  title,
  content,
  category,
  updatedAt,
  onClose,
}: {
  title: string;
  content: string;
  category: CategoryId | null;
  updatedAt: string;
  onClose: () => void;
}) {
  const { t } = useI18n();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="qd-fade-in fixed inset-0 z-50 overflow-y-auto bg-canvas">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-canvas/90 px-4 py-3 backdrop-blur-md md:px-8">
        <span className="text-[12px] font-medium uppercase tracking-wider text-ink-soft">
          {t("notes.fullscreenTitle")}
        </span>
        <button
          type="button"
          aria-label={t("notes.fullscreenExit")}
          onClick={onClose}
          className="grid h-9 w-9 place-items-center rounded-[10px] text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink"
        >
          <X className="h-[18px] w-[18px]" />
        </button>
      </div>
      <article className="mx-auto max-w-3xl px-5 py-10 md:px-8 md:py-14">
        {category && (
          <span className="mb-3 inline-block rounded-full bg-brand-soft px-3 py-1 text-[11.5px] font-medium text-brand-ink">
            {t(`cat.${category}`)}
          </span>
        )}
        <h1 className="text-[26px] font-semibold leading-snug tracking-tight text-ink md:text-[30px]">
          {title}
        </h1>
        <p className="mt-2 text-[12px] text-ink-soft">
          {t("notes.updatedAt")}: {updatedAt.slice(0, 10)}
        </p>
        <div className="mt-8 whitespace-pre-line text-[15px] leading-[1.85] text-ink md:text-[15.5px]">
          {content}
        </div>
        <p className="mt-12 text-center text-[11.5px] text-ink-soft">
          {t("notes.escHint")}
        </p>
      </article>
    </div>
  );
}
