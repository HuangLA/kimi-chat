import { useRef, useState } from "react";
import { GlassButton } from "@/components/ui/GlassButton";

interface ChatComposerProps {
  disabled?: boolean;
  isStreaming?: boolean;
  placeholder?: string;
  onSend: (content: string) => Promise<void>;
  onCancel?: () => void;
}

export function ChatComposer({
  disabled = false,
  isStreaming = false,
  placeholder = "给助手发消息，Enter 发送。",
  onSend,
  onCancel,
}: ChatComposerProps) {
  const [content, setContent] = useState("");
  const isComposingRef = useRef(false);

  async function submitCurrentContent() {
    if (isComposingRef.current) {
      return;
    }

    const value = content.trim();
    if (!value) {
      return;
    }

    await onSend(value);
    setContent("");
  }

  return (
    <form
      className="glass-subtle rounded-[20px] border border-white/10 p-2 sm:rounded-[28px] sm:p-3"
      onSubmit={async (event) => {
        event.preventDefault();
        await submitCurrentContent();
      }}
    >
      <textarea
        className="h-14 w-full resize-none rounded-[16px] bg-transparent px-3 py-2 text-sm leading-6 text-mist outline-none placeholder:text-cloud/70 sm:h-24 sm:rounded-[22px] sm:px-3 sm:py-3 sm:leading-7"
        placeholder={placeholder}
        rows={1}
        value={content}
        disabled={disabled}
        onChange={(event) => setContent(event.target.value)}
        onCompositionStart={() => {
          isComposingRef.current = true;
        }}
        onCompositionEnd={() => {
          isComposingRef.current = false;
        }}
        onKeyDown={async (event) => {
          const nativeEvent = event.nativeEvent as KeyboardEvent;
          const isImeComposing = isComposingRef.current || nativeEvent.isComposing || nativeEvent.keyCode === 229;
          if (isImeComposing) {
            return;
          }

          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            await submitCurrentContent();
          }
        }}
      />
      <div className="flex items-center justify-between gap-3 px-1 pb-0.5 pt-1 sm:pb-1 sm:pt-2">
        <p className="text-[10px] uppercase tracking-[0.18em] text-cloud sm:text-xs sm:tracking-[0.24em]">
          <span className="sm:hidden">{disabled ? "当前不可发送" : "Enter 发送"}</span>
          <span className="hidden sm:inline">{disabled ? "当前模型不可用或正在回复" : "Shift + Enter 换行，Enter 发送"}</span>
        </p>
        <div className="flex shrink-0 items-center gap-2">
          {isStreaming ? (
            <GlassButton className="px-3 py-2 text-xs sm:text-sm" tone="ghost" type="button" onClick={onCancel}>
              取消回复
            </GlassButton>
          ) : null}
          <GlassButton className="px-3 py-2 text-xs sm:px-3.5 sm:text-sm" disabled={disabled} type="submit">
            {disabled ? "回复中..." : "发送"}
          </GlassButton>
        </div>
      </div>
    </form>
  );
}
