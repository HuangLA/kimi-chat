import { useState } from "react";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassInput } from "@/components/ui/GlassInput";
import { cn } from "@/lib/cn";
import type { Conversation } from "@/types";

interface SidebarProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  loading: boolean;
  currentUsername?: string;
  isCreatingConversation?: boolean;
  onSelect: (conversationId: string) => void;
  onCreate: () => void;
  onRename: (conversationId: string, title: string) => void;
  onDelete: (conversationId: string) => void;
  onOpenSettings: () => void;
  onSignOut: () => void;
}

export function Sidebar({
  conversations,
  activeConversationId,
  loading,
  currentUsername,
  isCreatingConversation = false,
  onSelect,
  onCreate,
  onRename,
  onDelete,
  onOpenSettings,
  onSignOut,
}: SidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-cloud">Conversations</p>
          <h2 className="mt-1 font-display text-lg text-mist sm:text-xl">对话历史</h2>
        </div>
        <GlassButton
          className="px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm"
          disabled={isCreatingConversation}
          tone="ghost"
          onClick={onCreate}
          type="button"
        >
          新建
        </GlassButton>
      </div>

      <div className="scrollbar-soft min-h-0 flex-1 overflow-y-auto pr-1">
        <div className="space-y-3">
          {loading ? (
            <div className="rounded-[22px] border border-white/10 bg-white/5 px-4 py-4 text-sm text-cloud">
              正在加载会话...
            </div>
          ) : null}

          {!loading && conversations.length === 0 ? (
            <div className="rounded-[22px] border border-dashed border-white/10 px-4 py-4 text-sm leading-6 text-cloud">
              这里还没有会话。创建一个新对话，我们就可以开始了。
            </div>
          ) : null}

          {conversations.map((conversation) => {
            const active = conversation.id === activeConversationId;
            const isEditing = editingId === conversation.id;
            return (
              <div
                key={conversation.id}
                className={cn(
                  "rounded-[22px] border px-3.5 py-3 transition sm:rounded-[24px] sm:px-4 sm:py-3.5",
                  active
                    ? "border-tide/40 bg-tide/10"
                    : "border-white/8 bg-slate-950/20 hover:border-white/15 hover:bg-white/5",
                )}
              >
                {isEditing ? (
                  <form
                    className="space-y-3"
                    onSubmit={(event) => {
                      event.preventDefault();
                      onRename(conversation.id, draftTitle.trim() || conversation.title);
                      setEditingId(null);
                    }}
                  >
                    <GlassInput value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} autoFocus />
                    <div className="flex gap-2">
                      <GlassButton className="flex-1" tone="accent" type="submit">
                        保存
                      </GlassButton>
                      <GlassButton
                        className="flex-1"
                        tone="subtle"
                        type="button"
                        onClick={() => setEditingId(null)}
                      >
                        取消
                      </GlassButton>
                    </div>
                  </form>
                ) : (
                  <>
                    <button className="w-full text-left" onClick={() => onSelect(conversation.id)} type="button">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="truncate text-sm font-medium text-mist sm:text-base">{conversation.title}</h3>
                        <span className="rounded-full bg-white/8 px-2 py-1 text-[10px] uppercase tracking-[0.18em] text-cloud sm:text-[11px]">
                          {conversation.provider}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-5 text-cloud sm:text-sm sm:leading-6">
                        {conversation.last_message_preview ?? "还没有消息，点击继续。"}
                      </p>
                    </button>
                    <div className="mt-3 flex gap-2">
                      <GlassButton
                        className="flex-1 px-3 py-2 text-xs sm:text-sm"
                        tone="subtle"
                        type="button"
                        onClick={() => {
                          setEditingId(conversation.id);
                          setDraftTitle(conversation.title);
                        }}
                      >
                        重命名
                      </GlassButton>
                      <GlassButton
                        className="flex-1 px-3 py-2 text-xs sm:text-sm"
                        tone="ghost"
                        type="button"
                        onClick={() => onDelete(conversation.id)}
                      >
                        删除
                      </GlassButton>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="shrink-0 rounded-[22px] border border-white/10 bg-slate-950/20 px-4 py-3.5">
        <p className="text-xs uppercase tracking-[0.24em] text-cloud">Account</p>
        <div className="mt-2.5 flex items-center justify-between gap-3">
          <p className="truncate text-sm text-mist">{currentUsername ?? "未登录"}</p>
          <div className="flex items-center gap-2">
            <GlassButton className="px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm" tone="subtle" type="button" onClick={onOpenSettings}>
              设置
            </GlassButton>
            <GlassButton className="px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm" tone="ghost" type="button" onClick={onSignOut}>
              退出登录
            </GlassButton>
          </div>
        </div>
      </div>
    </div>
  );
}
