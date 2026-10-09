import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type Lang = "tr" | "en" | "de";

const SUPPORTED: Lang[] = ["tr", "en", "de"];
const STORAGE_KEY = "qd_lang";

/** Sistem dili (tarayıcı dili) algıla; desteklenmiyorsa İngilizce. */
function detectLang(): Lang {
  try {
    const stored = localStorage.getItem(STORAGE_KEY) as Lang | null;
    if (stored && SUPPORTED.includes(stored)) return stored;
    const nav = (navigator.languages?.[0] ?? navigator.language ?? "en").slice(0, 2).toLowerCase();
    if (nav === "tr" || nav === "de") return nav;
    return "en";
  } catch {
    return "en";
  }
}

type Dict = Record<string, string>;

import { TR } from "./tr";
import { EN } from "./en";
import { DE } from "./de";

const DICTS: Record<Lang, Dict> = { tr: TR, en: EN, de: DE };

interface I18nState {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nState | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectLang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* depolama kapalıysa sorun değil */
    }
  }, []);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => {
      let value = DICTS[lang][key] ?? DICTS.en[key] ?? key;
      if (vars) {
        for (const [name, replacement] of Object.entries(vars)) {
          value = value.replaceAll(`{${name}}`, String(replacement));
        }
      }
      return value;
    },
    [lang],
  );

  return (
    <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>
  );
}

export function useI18n(): I18nState {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n, I18nProvider içinde kullanılmalı");
  return ctx;
}

export const LANG_LABELS: Record<Lang, string> = { tr: "Türkçe", en: "English", de: "Deutsch" };
