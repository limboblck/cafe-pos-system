import { cn } from "../../lib/utils";

const TONES = {
  neutral: "bg-[#f3e8df] text-[#6b3f26]",
  ok: "bg-[#e6f5ed] text-[#1f7a4d]",
  warn: "bg-[#fdf2e3] text-[#9a5b13]",
  danger: "bg-[#fef3f2] text-[#b42318]",
};

export function Badge({ className, tone = "neutral", ...props }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        TONES[tone] || TONES.neutral,
        className
      )}
      {...props}
    />
  );
}
