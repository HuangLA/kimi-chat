import { cn } from "@/lib/cn";
import type { ChatMessage } from "@/types";

interface MessageBubbleProps {
  message: ChatMessage;
  streaming?: boolean;
}

export function MessageBubble({ message, streaming = false }: MessageBubbleProps) {
  const isUser = message.role === "user";
  const showStreamingPlaceholder = streaming && !message.content.trim();

  return (
    <div className={cn("flex w-full min-w-0 max-w-full shrink-0 overflow-x-hidden py-1", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "min-w-0 max-w-full rounded-[24px] px-4 py-4 text-[15px] leading-7 sm:rounded-[28px] sm:px-5 sm:py-4.5 sm:text-base sm:leading-8",
          isUser
            ? "w-auto min-w-[16rem] max-w-[90%] sm:min-w-[18rem] sm:max-w-[82%] xl:max-w-[48rem]"
            : "w-full max-w-[98%] sm:max-w-[92%] xl:max-w-[60rem]",
          isUser
            ? "bg-gradient-to-br from-tide/90 to-emerald-300/80 text-ink"
            : "glass-subtle text-mist",
        )}
      >
        <div className="mb-2 flex min-w-0 items-center gap-2 text-[11px] uppercase tracking-[0.18em] sm:text-xs">
          <span className={isUser ? "text-ink/70" : "text-cloud"}>{isUser ? "You" : "Assistant"}</span>
          {!isUser && message.model_name ? (
            <span className="min-w-0 truncate text-cloud/70 normal-case tracking-normal" title={message.model_name}>
              {message.model_name}
            </span>
          ) : null}
        </div>
        {showStreamingPlaceholder ? (
          <div aria-live="polite" className="flex items-center gap-3 text-cloud">
            <div className="flex gap-1">
              <span className="h-2 w-2 animate-pulse rounded-full bg-current [animation-delay:0ms]" />
              <span className="h-2 w-2 animate-pulse rounded-full bg-current [animation-delay:150ms]" />
              <span className="h-2 w-2 animate-pulse rounded-full bg-current [animation-delay:300ms]" />
            </div>
            <span>正在组织回复...</span>
          </div>
        ) : (
          <p className={cn("max-w-full whitespace-pre-wrap [word-break:break-word]", !isUser && "[overflow-wrap:anywhere]")}>
            {message.content}
            {streaming ? <span className="ml-1 inline-block h-4 w-[2px] animate-pulse bg-current align-middle" /> : null}
          </p>
        )}
      </div>
    </div>
  );
}
