import type { ButtonHTMLAttributes, PropsWithChildren } from "react";
import { cn } from "@/lib/cn";

type Tone = "accent" | "ghost" | "subtle";

interface GlassButtonProps extends PropsWithChildren, ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: Tone;
}

const toneClasses: Record<Tone, string> = {
  accent: "bg-gradient-to-r from-tide/90 to-emerald-300/85 text-ink shadow-glow",
  ghost: "bg-white/6 text-mist hover:bg-white/10",
  subtle: "bg-slate-950/30 text-mist hover:bg-slate-950/45",
};

export function GlassButton({ tone = "accent", className, children, ...props }: GlassButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-semibold transition duration-200 disabled:cursor-not-allowed disabled:opacity-50",
        toneClasses[tone],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

