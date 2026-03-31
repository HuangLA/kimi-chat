import type { PropsWithChildren } from "react";
import { cn } from "@/lib/cn";

interface GlassPanelProps extends PropsWithChildren {
  className?: string;
}

export function GlassPanel({ className, children }: GlassPanelProps) {
  return <div className={cn("glass-surface rounded-[28px]", className)}>{children}</div>;
}

