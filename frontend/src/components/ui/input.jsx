import { cn } from "../../lib/utils";

export function Input({ className, ...props }) {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-[10px] border border-[#e6dfd6] bg-white px-3 text-sm text-[#1e1916] placeholder:text-[#9b9086] focus:border-[#6b3f26] focus:outline-none focus:ring-4 focus:ring-[#6b3f26]/10 disabled:bg-[#fbf9f6] disabled:text-[#6c6259]",
        className
      )}
      {...props}
    />
  );
}
