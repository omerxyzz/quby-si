export type CategoryId = "universite" | "kisisel" | "is" | "projeler";

export interface CategoryStyle {
  label: string;
  /** small solid dot */
  dot: string;
  /** pill label */
  chip: string;
  /** calendar event block */
  event: string;
  /** progress / accent bar */
  bar: string;
}

export const CATEGORIES: Record<CategoryId, CategoryStyle> = {
  universite: {
    label: "Üniversite",
    dot: "bg-brand",
    chip: "bg-brand-soft text-brand-ink",
    event: "bg-brand-soft/80 border-l-brand",
    bar: "bg-brand",
  },
  kisisel: {
    label: "Kişisel",
    dot: "bg-success",
    chip: "bg-success-soft text-success-ink",
    event: "bg-success-soft/80 border-l-success",
    bar: "bg-success",
  },
  is: {
    label: "İş",
    dot: "bg-accent-blue",
    chip: "bg-blue-soft text-blue-ink",
    event: "bg-blue-soft/80 border-l-accent-blue",
    bar: "bg-accent-blue",
  },
  projeler: {
    label: "Projeler",
    dot: "bg-accent-amber",
    chip: "bg-yellow-soft text-yellow-ink",
    event: "bg-yellow-soft/80 border-l-accent-amber",
    bar: "bg-accent-amber",
  },
};

export const SPACES = [
  { id: "universite", label: "Üniversite", count: 7 },
  { id: "kisisel", label: "Kişisel", count: 5 },
  { id: "is", label: "İş", count: 8 },
  { id: "projeler", label: "Projeler", count: 4 },
] as const;
