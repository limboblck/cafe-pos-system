import { cn } from "../../lib/utils";

const VARIANTS = {
  default: "bg-[#6b3f26] text-white border-[#6b3f26] hover:bg-[#55311d]",
  outline: "bg-white text-[#1e1916] border-[#e6dfd6] hover:bg-[#fbf9f6] hover:border-[#cfc4b7]",
  active: "bg-[#f3e8df] text-[#6b3f26] border-[#6b3f26]",
  danger: "bg-[#fef3f2] text-[#b42318] border-[#f4c7c3] hover:bg-[#fde4e2]",
  ghost: "bg-transparent text-[#6c6259] border-transparent hover:bg-[#f3e8df]/60 hover:text-[#1e1916]",
};

const SIZES = {
  sm: "h-8 px-3 text-xs",
  md: "h-9 px-3.5 text-[13px]",
  lg: "h-11 px-4 text-sm",
  icon: "h-8 w-8 p-0",
};

export function Button({
  className,
  variant = "outline",
  size = "md",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-[10px] border font-semibold whitespace-nowrap transition-all tabular-nums disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99]",
        VARIANTS[variant] || VARIANTS.outline,
        SIZES[size] || SIZES.md,
        className
      )}
      {...props}
    />
  );
}
