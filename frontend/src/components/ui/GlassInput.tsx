import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

interface GlassInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export function GlassInput({ label, className, ...props }: GlassInputProps) {
  return (
    <label className="flex flex-col gap-2 text-sm text-cloud">
      {label ? <span>{label}</span> : null}
      <input
        className={cn(
          "glass-subtle rounded-2xl border border-white/10 px-4 py-3 text-mist outline-none transition focus:border-tide/60 focus:ring-2 focus:ring-tide/30",
          className,
        )}
        {...props}
      />
    </label>
  );
}

