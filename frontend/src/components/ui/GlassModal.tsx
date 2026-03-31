import type { PropsWithChildren } from "react";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { cn } from "@/lib/cn";

interface GlassModalProps extends PropsWithChildren {
  open: boolean;
  title: string;
  onClose: () => void;
  variant?: "dialog" | "sheet";
}

export function GlassModal({ open, title, onClose, children, variant = "dialog" }: GlassModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div
      className={cn(
        "fixed inset-0 z-50 overflow-x-hidden bg-black/45 backdrop-blur-sm",
        variant === "sheet" ? "flex items-end px-0 py-0 sm:px-4 sm:py-6" : "px-4 py-6",
      )}
    >
      <div
        className={cn(
          "mx-auto",
          variant === "sheet"
            ? "w-full max-w-2xl"
            : "max-h-[calc(100dvh-3rem)] max-w-lg",
        )}
      >
        <GlassPanel
          className={cn(
            "flex min-h-0 flex-col overflow-hidden",
            variant === "sheet"
              ? "max-h-[min(78dvh,720px)] rounded-t-[32px] rounded-b-none border-b-0 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:max-h-[calc(100dvh-3rem)] sm:rounded-[28px] sm:border sm:border-white/10 sm:p-5"
              : "max-h-[calc(100dvh-3rem)] p-5",
          )}
        >
          {variant === "sheet" ? <div className="mx-auto mb-4 h-1.5 w-14 rounded-full bg-white/15" /> : null}
          <div className="mb-4 flex shrink-0 items-center justify-between">
            <h3 className="font-display text-lg text-mist">{title}</h3>
            <button className="text-cloud transition hover:text-mist" onClick={onClose} type="button">
              关闭
            </button>
          </div>
          <div className="scrollbar-soft min-h-0 flex-1 overflow-x-hidden overflow-y-auto pr-1">{children}</div>
        </GlassPanel>
      </div>
    </div>
  );
}
