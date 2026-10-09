/** Genel Bakış düğmesi ve sol menü için ortak "Ses ile Planla" açma olayı. */
export const VOICE_PLAN_OPEN = "qd:voice-plan-open";

export function openVoicePlan() {
  window.dispatchEvent(new CustomEvent(VOICE_PLAN_OPEN));
}
