import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import { REFRESH_EVENT } from "./refresh";
import type { CategoryId } from "../data/categories";

export const AREA_IDS: CategoryId[] = ["universite", "kisisel", "is", "projeler"];

/** Hash'teki ?alan= parametresini okur (alan filtresi). */
export function activeAreaFromHash(): CategoryId | null {
  try {
    const q = window.location.hash.split("?")[1] ?? "";
    const val = new URLSearchParams(q).get("alan");
    return AREA_IDS.includes(val as CategoryId) ? (val as CategoryId) : null;
  } catch {
    return null;
  }
}

/**
 * Alan başına bekleyen (tamamlanmamış) görev sayıları — canlı veri.
 * Veri değişim olayında kendini yeniler.
 */
export function useAreaCounts(): Record<CategoryId, number> {
  const [counts, setCounts] = useState<Record<CategoryId, number>>({
    universite: 0,
    kisisel: 0,
    is: 0,
    projeler: 0,
  });

  const load = useCallback(async () => {
    try {
      const data = await api.get<{ tasks?: { category: CategoryId; completed: boolean }[] } | { category: CategoryId; completed: boolean }[]>("/tasks");
      const tasks = Array.isArray(data) ? data : (data.tasks ?? []);
      const next: Record<CategoryId, number> = { universite: 0, kisisel: 0, is: 0, projeler: 0 };
      for (const t of tasks) {
        if (!t.completed && next[t.category] !== undefined) next[t.category] += 1;
      }
      setCounts(next);
    } catch {
      /* sayaç sessiz kalır */
    }
  }, []);

  useEffect(() => {
    void load();
    const handler = () => void load();
    window.addEventListener(REFRESH_EVENT, handler);
    // Hash gezinmesi sayfayı yeniden yüklemez; sayaçları o an tazele.
    window.addEventListener("hashchange", handler);
    return () => {
      window.removeEventListener(REFRESH_EVENT, handler);
      window.removeEventListener("hashchange", handler);
    };
  }, [load]);

  return counts;
}
