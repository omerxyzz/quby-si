import { cn } from "../../lib/utils";

const SIZES = {
  xs: "h-6 w-6 text-[9px]",
  sm: "h-8 w-8 text-[11px]",
  md: "h-9 w-9 text-xs",
} as const;

export function Avatar({
  name = "Deniz Kaya",
  size = "sm",
  className,
}: {
  name?: string;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toLocaleUpperCase("tr-TR");

  return (
    <span
      title={name}
      className={cn(
        "grid shrink-0 select-none place-items-center rounded-full bg-gradient-to-br from-brand to-accent-blue font-semibold text-white",
        SIZES[size],
        className,
      )}
    >
      {initials}
    </span>
  );
}
