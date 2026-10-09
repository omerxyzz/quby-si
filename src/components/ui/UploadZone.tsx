import { Image as ImageIcon } from "lucide-react";
import { cn } from "../../lib/utils";

export function UploadZone({
  className,
  onClick,
}: {
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => e.key === "Enter" && onClick?.()}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line bg-surface px-6 py-10 text-center transition-colors hover:border-brand/50 hover:bg-brand-soft/25",
        className,
      )}
    >
      <span className="grid h-12 w-12 place-items-center rounded-xl bg-blue-soft text-blue-ink">
        <ImageIcon className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-medium text-ink">Fotoğraf yükle veya seç</p>
      <p className="mt-1 text-xs text-ink-soft">JPG, PNG, WEBP · en fazla 5 MB</p>
    </div>
  );
}
