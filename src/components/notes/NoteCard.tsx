import { cn } from "../../lib/utils";
import type { Note } from "../../lib/types";
import { CATEGORIES } from "../../data/categories";

const STRIP_BY_CATEGORY = {
  universite: "bg-brand",
  kisisel: "bg-success",
  is: "bg-accent-blue",
  projeler: "bg-accent-amber",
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

export function NoteCard({ note }: { note: Note }) {
  return (
    <article className="group flex cursor-pointer flex-col rounded-2xl border border-line bg-surface p-4 shadow-card transition-all hover:-translate-y-0.5 hover:border-ink-soft/25 hover:shadow-soft">
      {note.category && (
        <span
          className={cn("mb-3 block h-1 w-10 rounded-full", STRIP_BY_CATEGORY[note.category])}
        />
      )}
      <h3 className="text-[15px] font-semibold tracking-tight text-ink">{note.title}</h3>
      <p className="mt-1.5 line-clamp-3 flex-1 whitespace-pre-line text-[13px] leading-relaxed text-ink-soft">
        {note.content || "İçerik yok — açıp yazmaya başla."}
      </p>
      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="truncate text-[11px] text-ink-soft">
          {timeAgo(note.updatedAt)} düzenlendi
        </span>
        {note.category && (
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium",
              CATEGORIES[note.category].chip,
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", CATEGORIES[note.category].dot)} />
            {CATEGORIES[note.category].label}
          </span>
        )}
      </div>
    </article>
  );
}
