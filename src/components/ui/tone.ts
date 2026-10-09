export type Tone = "brand" | "success" | "yellow" | "blue" | "coral";

/** Pastel icon-chip treatment shared across metric cards, rows and lists. */
export const TONE_CHIP: Record<Tone, string> = {
  brand: "bg-brand-soft text-brand-ink",
  success: "bg-success-soft text-success-ink",
  yellow: "bg-yellow-soft text-yellow-ink",
  blue: "bg-blue-soft text-blue-ink",
  coral: "bg-coral-soft text-coral-ink",
};

/** Matching solid bar / fill colors. */
export const TONE_BAR: Record<Tone, string> = {
  brand: "bg-brand",
  success: "bg-success",
  yellow: "bg-accent-amber",
  blue: "bg-accent-blue",
  coral: "bg-coral",
};
