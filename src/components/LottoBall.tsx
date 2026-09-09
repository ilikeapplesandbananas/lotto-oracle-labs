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
        "ball animate-in fade-in zoom-in-75 duration-300 fill-mode-both",
        bonus && "ball-bonus",
        size === "md" ? "h-14 w-14 text-xl" : "h-10 w-10 text-sm",
      )}
      style={{ animationDelay: `${delay}ms` }}
      aria-label={bonus ? `Bonus number ${value}` : `Number ${value}`}
    >
      {String(value).padStart(2, "0")}
    </span>
  );
}
