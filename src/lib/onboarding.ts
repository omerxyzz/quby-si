/** Kullanım turu: ilk girişte otomatik, Yardım Merkezi'nden her zaman açılabilir. */
export const ONBOARDING_OPEN = "qd:onboarding-open";

export function openOnboarding() {
  window.dispatchEvent(new CustomEvent(ONBOARDING_OPEN));
}

export function tourStorageKey(userId?: string): string {
  return `qd_tour_done_${userId ?? "guest"}`;
}

export function isTourDone(userId?: string): boolean {
  try {
    return localStorage.getItem(tourStorageKey(userId)) === "1";
  } catch {
    return false;
  }
}

export function markTourDone(userId?: string) {
  try {
    localStorage.setItem(tourStorageKey(userId), "1");
  } catch {
    /* depolama kapalıysa sorun değil */
  }
}
