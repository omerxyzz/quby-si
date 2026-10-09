import { useEffect, useRef, useState } from "react";
import { Globe } from "lucide-react";
import { cn } from "../lib/utils";
import { LANG_LABELS, useI18n, type Lang } from "./index";

const LANGS: Lang[] = ["tr", "en", "de"];

export function LanguageSwitcher({ variant = "header" }: { variant?: "header" | "landing" }) {
  const { lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Dil seçimi"
        className={cn(
          "inline-flex items-center gap-1.5 text-[13px] font-medium transition-colors",
          variant === "header"
            ? "h-9 rounded-[10px] px-2.5 text-ink-soft hover:bg-surface-2 hover:text-ink"
            : "rounded-xl border border-line bg-surface px-3.5 py-2 text-ink hover:border-ink-soft/30",
        )}
      >
        <Globe className="h-4 w-4" />
        {LANG_LABELS[lang]}
      </button>
      {open && (
        <div className="qd-fade-in absolute right-0 z-40 mt-1.5 w-36 rounded-xl border border-line bg-surface p-1 shadow-lift">
          {LANGS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setLang(item);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors hover:bg-surface-2",
                item === lang ? "font-semibold text-brand-ink" : "text-ink",
              )}
            >
              {LANG_LABELS[item]}
              {item === lang && <span className="text-brand">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
