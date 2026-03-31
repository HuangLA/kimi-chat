import { useEffect, useRef } from "react";
import { MessageBubble } from "@/components/chat/MessageBubble";
import type { ChatMessage } from "@/types";

interface MessageListProps {
  messages: ChatMessage[];
}

export function MessageList({ messages }: MessageListProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const previousMessageCountRef = useRef(0);

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    const container = containerRef.current;
    const previousMessageCount = previousMessageCountRef.current;
    const behavior = previousMessageCount === 0 ? "auto" : "smooth";
    const frame = window.requestAnimationFrame(() => {
      container.scrollTo({
        top: container.scrollHeight,
        behavior,
      });
    });
    previousMessageCountRef.current = messages.length;

    return () => window.cancelAnimationFrame(frame);
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="glass-subtle flex h-full min-h-0 w-full flex-1 items-center justify-center overflow-hidden rounded-[20px] border border-dashed border-white/10 px-4 text-center text-sm leading-7 text-cloud sm:rounded-[30px] sm:px-6">
        开始一个新问题吧。系统会自动保存历史，并在合适的时候使用你的偏好记忆。
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-testid="message-list"
      className="scrollbar-soft glass-subtle flex h-full min-h-0 w-full max-w-full flex-1 touch-pan-y flex-col gap-3 overflow-x-hidden overflow-y-auto overscroll-x-none overscroll-y-contain rounded-[20px] border border-white/10 px-2.5 py-2.5 pr-2 sm:gap-4 sm:rounded-[30px] sm:px-5 sm:py-5 lg:px-6 lg:py-6"
    >
      {messages.map((message) => (
        <MessageBubble
          key={message.id}
          message={message}
          streaming={message.id === "__draft_assistant__"}
        />
      ))}
    </div>
  );
}
