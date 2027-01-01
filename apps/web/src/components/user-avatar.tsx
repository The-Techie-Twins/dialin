import { cn, getInitials } from "../lib/utils";

const AVATAR_TONES = [
  "bg-blue-50 text-blue-700 border-blue-200/80",
  "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  "bg-amber-50 text-amber-800 border-amber-200/80",
  "bg-slate-100 text-slate-700 border-slate-200",
  "bg-rose-50 text-rose-700 border-rose-200/80",
  "bg-sky-50 text-sky-700 border-sky-200/80",
];

function getToneIndex(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % AVATAR_TONES.length;
  }
  return Math.abs(hash) % AVATAR_TONES.length;
}

export function UserAvatar({
  name,
  size = "sm",
  className,
}: {
  name: string;
  size?: "xs" | "sm" | "md";
  className?: string;
}) {
  const tone = AVATAR_TONES[getToneIndex(name || "U")];
  const sizeClass =
    size === "xs"
      ? "h-6 w-6 text-[10px]"
      : size === "md"
        ? "h-9 w-9 text-xs"
        : "h-7 w-7 text-[11px]";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border font-semibold select-none",
        tone,
        sizeClass,
        className
      )}
      aria-hidden="true"
    >
      {getInitials(name || "?")}
    </span>
  );
}
