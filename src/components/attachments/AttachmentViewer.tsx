import { useEffect } from "react";
import { X } from "lucide-react";

/** Ek tam ekran görüntüleyici: görseller lightbox, PDF'ler yeni sekmede açılır. */
export function AttachmentViewer({
  attachment,
  onClose,
}: {
  attachment: { id: string; mime: string } | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!attachment) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [attachment, onClose]);

  if (!attachment) return null;
  const url = `/api/attachments/${attachment.id}`;

  return (
    <div
      className="qd-fade-in fixed inset-0 z-[60] flex items-center justify-center bg-ink/80 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <button
        type="button"
        aria-label="Kapat"
        onClick={onClose}
        className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20"
      >
        <X className="h-5 w-5" />
      </button>
      <img
        src={url}
        alt="Ek"
        className="max-h-full max-w-full rounded-xl object-contain shadow-lift"
        onClick={(event) => event.stopPropagation()}
      />
    </div>
  );
}

/** PDF gibi tarayıcıda açılan ekler için: yeni sekmede açar. */
export function openAttachment(mime: string, id: string) {
  if (mime === "application/pdf") {
    window.open(`/api/attachments/${id}`, "_blank", "noopener");
  }
}
