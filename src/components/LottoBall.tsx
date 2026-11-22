import { cn } from "@/lib/utils";

export function LottoBall({
  value,
  bonus = false,
  size = "md",
  delay = 0,
}: {
  value: number;
  bonus?: boolean;
  size?: "sm" | "md";
  delay?: number;
}) {
  return (
    <span
      className={cn(
        "ball animate-in fade-in zoom-in-90 duration-200 fill-mode-both",
        bonus && "ball-bonus",
        size === "md" ? "h-11 w-11 text-base sm:h-12 sm:w-12 sm:text-lg" : "h-8 w-8 text-xs",
      )}
      style={{ animationDelay: `${delay}ms` }}
      aria-label={bonus ? `Bonus number ${value}` : `Number ${value}`}
    >
      {String(value).padStart(2, "0")}
    </span>
  );
}
