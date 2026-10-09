import { useEffect } from "react";

/**
 * Sunucu taraflı değişiklikten sonra (ör. kenar çubuğundaki "+ Yeni görev")
 * sayfaların verilerini yeniden yüklemesi için global olay.
 */
export const REFRESH_EVENT = "qd:data-changed";

export function notifyDataChanged() {
  window.dispatchEvent(new CustomEvent(REFRESH_EVENT));
}

export function useDataRefresh(reload: () => void) {
  useEffect(() => {
    const handler = () => reload();
    window.addEventListener(REFRESH_EVENT, handler);
    return () => window.removeEventListener(REFRESH_EVENT, handler);
  }, [reload]);
}
