import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createConversation, deleteConversation, fetchConversationMessages, listConversations, renameConversation } from "@/api/conversations";
import { createMemory, deleteMemory, listMemories } from "@/api/memories";
import { listModels } from "@/api/models";
import { streamChat } from "@/api/chat";
import { Sidebar } from "@/components/chat/Sidebar";
import { MessageList } from "@/components/chat/MessageList";
import { ChatComposer } from "@/components/chat/ChatComposer";
import { ModelPicker } from "@/components/chat/ModelPicker";
import { MemoryPanel } from "@/components/chat/MemoryPanel";
import { BrandMark } from "@/components/ui/BrandMark";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassModal } from "@/components/ui/GlassModal";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { useAuthStore } from "@/stores/authStore";
import { useChatStore } from "@/stores/chatStore";
import type { Conversation } from "@/types";

function hasEphemeralAssistant(messages: { id: string }[]) {
  return messages.some(
    (message) =>
      message.id === "__draft_assistant__" ||
      message.id.startsWith("assistant-error-") ||
      message.id.startsWith("assistant-cancelled-"),
  );
}

function areMessagesEquivalent(
  currentMessages: {
    id: string;
    role: string;
    content: string;
    created_at: string;
    provider?: string | null;
    model_name?: string | null;
  }[],
  nextMessages: {
    id: string;
    role: string;
    content: string;
    created_at: string;
    provider?: string | null;
    model_name?: string | null;
  }[],
) {
  if (currentMessages.length !== nextMessages.length) {
    return false;
  }

  return currentMessages.every((message, index) => {
    const next = nextMessages[index];
    return (
      message.id === next.id &&
      message.role === next.role &&
      message.content === next.content &&
      message.created_at === next.created_at &&
      (message.provider ?? null) === (next.provider ?? null) &&
      (message.model_name ?? null) === (next.model_name ?? null)
    );
  });
}

function sortConversations(conversations: Conversation[]) {
  return [...conversations].sort((left, right) => right.updated_at.localeCompare(left.updated_at));
}

export default function ChatPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const streamAbortControllerRef = useRef<AbortController | null>(null);
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);
  const {
    conversations,
    messagesByConversation,
    activeConversationId,
    providerGroups,
    selectedProvider,
    selectedModelName,
    isStreaming,
    resetWorkspace,
    setConversations,
    upsertConversation,
    removeConversation,
    setMessages,
    appendOptimisticUserMessage,
    startAssistantDraft,
    appendAssistantDelta,
    replaceAssistantDraft,
    cancelAssistantDraft,
    setActiveConversationId,
    setProviderGroups,
    setModelSelection,
    setStreaming,
  } = useChatStore();

  const conversationsQuery = useQuery({
    queryKey: ["conversations"],
    queryFn: listConversations,
  });
  const modelsQuery = useQuery({
    queryKey: ["models"],
    queryFn: listModels,
  });
  const memoriesQuery = useQuery({
    queryKey: ["memories"],
    queryFn: listMemories,
  });
  const activeConversationMessagesQuery = useQuery({
    queryKey: ["messages", activeConversationId],
    queryFn: () => fetchConversationMessages(activeConversationId!),
    enabled: Boolean(activeConversationId),
  });

  const createConversationMutation = useMutation({
    mutationFn: ({
      title,
      provider,
      modelName,
    }: {
      title?: string;
      provider?: string;
      modelName?: string;
    }) => createConversation(title, provider, modelName),
    onSuccess: (conversation) => {
      queryClient.setQueryData<Conversation[]>(["conversations"], (current = []) =>
        sortConversations([conversation, ...current.filter((item) => item.id !== conversation.id)]),
      );
      upsertConversation(conversation);
      setActiveConversationId(conversation.id);
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
  const renameConversationMutation = useMutation({
    mutationFn: ({ conversationId, title }: { conversationId: string; title: string }) =>
      renameConversation(conversationId, title),
    onSuccess: (conversation) => {
      queryClient.setQueryData<Conversation[]>(["conversations"], (current = []) =>
        sortConversations([conversation, ...current.filter((item) => item.id !== conversation.id)]),
      );
      upsertConversation(conversation);
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
  const deleteConversationMutation = useMutation({
    mutationFn: deleteConversation,
    onSuccess: (_, conversationId) => {
      queryClient.setQueryData<Conversation[]>(["conversations"], (current = []) =>
        current.filter((item) => item.id !== conversationId),
      );
      removeConversation(conversationId);
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
  const createMemoryMutation = useMutation({
    mutationFn: createMemory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["memories"] }),
  });
  const deleteMemoryMutation = useMutation({
    mutationFn: deleteMemory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["memories"] }),
  });
  const createConversationAsync = createConversationMutation.mutateAsync;
  const isCreatingConversation = createConversationMutation.isPending;

  useEffect(() => {
    if (!conversationsQuery.data) {
      return;
    }

    const hasActiveConversationInQuery = conversationsQuery.data.some((conversation) => conversation.id === activeConversationId);
    const hasActiveConversationLocally = conversations.some((conversation) => conversation.id === activeConversationId);
    if (activeConversationId && hasActiveConversationLocally && !hasActiveConversationInQuery) {
      return;
    }

    setConversations(conversationsQuery.data);
    if (conversationsQuery.data.length === 0) {
      if (activeConversationId) {
        setActiveConversationId(null);
      }
      return;
    }

    const hasActiveConversation = conversationsQuery.data.some((conversation) => conversation.id === activeConversationId);
    if (!hasActiveConversation) {
      setActiveConversationId(conversationsQuery.data[0].id);
    }
  }, [conversations, conversationsQuery.data, activeConversationId, setActiveConversationId, setConversations]);

  useEffect(() => {
    if (modelsQuery.data) {
      setProviderGroups(modelsQuery.data);
    }
  }, [modelsQuery.data, setProviderGroups]);

  useEffect(() => {
    if (activeConversationId && activeConversationMessagesQuery.data) {
      const localMessages = useChatStore.getState().messagesByConversation[activeConversationId] ?? [];
      if (hasEphemeralAssistant(localMessages)) {
        return;
      }
      if (areMessagesEquivalent(localMessages, activeConversationMessagesQuery.data)) {
        return;
      }
      setMessages(activeConversationId, activeConversationMessagesQuery.data);
    }
  }, [activeConversationId, activeConversationMessagesQuery.data, setMessages]);

  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === activeConversationId) ?? null,
    [conversations, activeConversationId],
  );
  const activeMessages = activeConversationId ? messagesByConversation[activeConversationId] ?? [] : [];
  const currentGroup = providerGroups.find((group) => group.provider === selectedProvider) ?? providerGroups[0] ?? null;
  const currentModel = currentGroup?.models.find((model) => model.id === selectedModelName) ?? currentGroup?.models[0] ?? null;
  const hasSelectableModel = Boolean(currentGroup && currentModel);
  const currentProviderTitle = currentGroup?.title ?? selectedProvider;
  const currentModelTitle = currentModel?.label ?? selectedModelName;

  async function handleCreateConversation() {
    const created = await createConversationAsync({
      title: undefined,
      provider: hasSelectableModel ? currentGroup?.provider : undefined,
      modelName: hasSelectableModel ? currentModel?.id : undefined,
    });
    setSidebarOpen(false);
    return created.id;
  }

  async function ensureConversation() {
    if (activeConversationId) {
      return activeConversationId;
    }
    return handleCreateConversation();
  }

  async function handleSend(content: string) {
    if (!hasSelectableModel || !currentGroup || !currentModel) {
      navigate("/settings");
      return;
    }
    const conversationId = await ensureConversation();
    await queryClient.cancelQueries({ queryKey: ["messages", conversationId] });
    appendOptimisticUserMessage(conversationId, content);
    startAssistantDraft(conversationId);
    setStreaming(true);
    let hasRefreshedConversationList = false;
    let shouldInvalidateMessages = false;

    const refreshConversationList = async () => {
      if (hasRefreshedConversationList) {
        return;
      }
      hasRefreshedConversationList = true;
      await queryClient.invalidateQueries({ queryKey: ["conversations"] });
    };

    try {
      const controller = new AbortController();
      streamAbortControllerRef.current = controller;
      await streamChat(
        {
          conversation_id: conversationId,
          content,
          provider: currentGroup.provider,
          model_name: currentModel.id,
        },
        {
          onMeta: () => {
            void refreshConversationList();
          },
          onChunk: (delta) => appendAssistantDelta(conversationId, delta),
          onDone: (message) => {
            void refreshConversationList();
            shouldInvalidateMessages = true;
            replaceAssistantDraft(conversationId, message);
          },
          onError: (message) => {
            void refreshConversationList();
            replaceAssistantDraft(conversationId, {
              id: `assistant-error-${Date.now()}`,
              role: "assistant",
              content: `生成失败：${message}`,
              created_at: new Date().toISOString(),
            });
          },
        },
        {
          signal: controller.signal,
        },
      );
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        void refreshConversationList();
        cancelAssistantDraft(conversationId);
      } else {
        void refreshConversationList();
        const message = error instanceof Error ? error.message : "流式请求失败";
        replaceAssistantDraft(conversationId, {
          id: `assistant-error-${Date.now()}`,
          role: "assistant",
          content: `生成失败：${message}`,
          created_at: new Date().toISOString(),
        });
      }
    } finally {
      streamAbortControllerRef.current = null;
      setStreaming(false);
      await Promise.all([
        ...(hasRefreshedConversationList ? [] : [queryClient.invalidateQueries({ queryKey: ["conversations"] })]),
        ...(shouldInvalidateMessages ? [queryClient.invalidateQueries({ queryKey: ["messages", conversationId] })] : []),
        queryClient.invalidateQueries({ queryKey: ["memories"] }),
      ]);
    }
  }

  function handleModelSelection(provider: string, modelName: string) {
    setModelSelection(provider, modelName);
  }

  function handleDeleteConversation(conversationId: string) {
    deleteConversationMutation.mutate(conversationId);
  }

  function handleCancelStreaming() {
    const controller = streamAbortControllerRef.current;
    if (!controller) {
      return;
    }
    controller.abort();
    streamAbortControllerRef.current = null;
    setStreaming(false);
  }

  function handleSignOut() {
    streamAbortControllerRef.current?.abort();
    streamAbortControllerRef.current = null;
    queryClient.clear();
    resetWorkspace();
    clearSession();
  }

  const sidebarContent = (
    <Sidebar
      conversations={conversations}
      activeConversationId={activeConversationId}
      loading={conversationsQuery.isLoading}
      currentUsername={user?.username}
      isCreatingConversation={isCreatingConversation}
      onSelect={(conversationId) => {
        setActiveConversationId(conversationId);
        setSidebarOpen(false);
      }}
      onCreate={() => {
        void handleCreateConversation();
      }}
      onRename={(conversationId, title) => renameConversationMutation.mutate({ conversationId, title })}
      onDelete={handleDeleteConversation}
      onOpenSettings={() => {
        setSidebarOpen(false);
        navigate("/settings");
      }}
      onSignOut={handleSignOut}
    />
  );

  return (
    <div className="app-shell overflow-x-clip px-2 py-2 sm:px-4 sm:py-3">
      <div className="ambient-orb left-[-6rem] top-[-3rem] h-48 w-48 bg-tide/25" />
      <div className="ambient-orb bottom-[-7rem] right-[-3rem] h-64 w-64 bg-amber-300/15" />

      <div className="mx-auto grid h-[calc(100dvh-1rem-env(safe-area-inset-top))] max-w-[1720px] gap-2 overflow-x-clip pt-[env(safe-area-inset-top)] sm:h-[calc(100svh-1.5rem)] sm:gap-3 lg:grid-cols-[280px_minmax(0,1fr)_360px] 2xl:grid-cols-[300px_minmax(0,1fr)_400px]">
        <GlassPanel className="hidden min-h-0 p-4 lg:block">{sidebarContent}</GlassPanel>

        <GlassPanel className="flex min-h-0 flex-col gap-2.5 overflow-hidden p-2.5 sm:gap-4 sm:p-5">
          <header className="shrink-0 flex items-start justify-between gap-3 border-b border-white/10 pb-3 sm:flex-wrap sm:items-center sm:gap-4 sm:pb-4">
            <div className="flex items-center gap-3">
              <button
                className="rounded-full border border-white/10 bg-white/6 px-3 py-1.5 text-sm text-mist lg:hidden"
                onClick={() => setSidebarOpen(true)}
                type="button"
              >
                会话
              </button>
              <BrandMark />
            </div>

            <div className="flex max-w-[58%] flex-wrap items-center justify-end gap-2 sm:max-w-none sm:gap-3">
              <GlassButton
                className="px-3 xl:hidden"
                tone="subtle"
                type="button"
                onClick={() => setMobileInspectorOpen(true)}
              >
                工具
              </GlassButton>
              <GlassButton className="px-3" tone="subtle" type="button" onClick={() => navigate("/settings")}>
                设置
              </GlassButton>
              <div className="hidden max-w-full truncate rounded-full bg-white/6 px-3 py-2 text-xs text-cloud sm:block sm:px-4 sm:text-sm">
                {user ? `当前用户：${user.username}` : "正在恢复会话"}
              </div>
              <GlassButton className="px-3" tone="ghost" type="button" onClick={handleSignOut}>
                <span className="sm:hidden">退出</span>
                <span className="hidden sm:inline">退出登录</span>
              </GlassButton>
            </div>
          </header>

          <div className="flex min-h-0 flex-1 overflow-hidden">
            <section className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <div className="mx-auto flex min-h-0 w-full max-w-[1080px] flex-1 flex-col gap-2.5 sm:gap-4">
                <div className="shrink-0 rounded-[18px] border border-white/10 bg-slate-950/16 px-3 py-2 sm:rounded-[22px] sm:px-4 sm:py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex min-w-0 items-center gap-2 text-[10px] uppercase tracking-[0.24em] text-cloud sm:text-[11px] sm:tracking-[0.28em]">
                        <span>对话</span>
                        <span className="h-1 w-1 rounded-full bg-white/20" />
                        <span className="truncate">
                          {hasSelectableModel ? `${currentProviderTitle} · ${currentModelTitle}` : "先在设置中连接模型"}
                        </span>
                      </div>
                      <h1 className="mt-1 truncate font-display text-sm text-mist sm:text-lg lg:text-xl">
                        {activeConversation?.title ?? "新对话"}
                      </h1>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <GlassButton
                        className="px-3 py-1.5 text-xs sm:px-3.5 sm:py-2 sm:text-sm"
                        disabled={isCreatingConversation}
                        tone="subtle"
                        type="button"
                        onClick={() => {
                          void handleCreateConversation();
                        }}
                      >
                        新对话
                      </GlassButton>
                      <div className="rounded-full bg-tide/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.22em] text-tide sm:px-3.5 sm:py-1.5 sm:text-xs">
                        {isStreaming ? "回复中" : "就绪"}
                      </div>
                    </div>
                  </div>
                </div>

                {isStreaming ? (
                  <div
                    aria-live="polite"
                    className="shrink-0 flex items-center gap-3 rounded-[18px] border border-tide/20 bg-tide/10 px-3 py-2.5 text-sm text-mist sm:rounded-[22px] sm:px-4"
                  >
                    <div className="flex gap-1 text-tide">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-current [animation-delay:0ms]" />
                      <span className="h-2 w-2 animate-pulse rounded-full bg-current [animation-delay:150ms]" />
                      <span className="h-2 w-2 animate-pulse rounded-full bg-current [animation-delay:300ms]" />
                    </div>
                    <span>LLM 正在回复，请稍候。</span>
                  </div>
                ) : null}

                <div className="flex min-h-0 flex-1 overflow-hidden">
                  <MessageList messages={activeMessages} />
                </div>
                <div className="mt-auto shrink-0 pb-[calc(env(safe-area-inset-bottom)/2)]">
                  <ChatComposer
                    disabled={isStreaming || !hasSelectableModel}
                    isStreaming={isStreaming}
                    placeholder={hasSelectableModel ? "给助手发消息，Enter 发送。" : "先去设置页连接至少一个 provider。"}
                    onSend={handleSend}
                    onCancel={handleCancelStreaming}
                  />
                </div>
              </div>
            </section>
          </div>
        </GlassPanel>

        <GlassPanel className="hidden p-4 xl:block">
          <div className="flex h-full flex-col gap-4">
            <ModelPicker
              groups={providerGroups}
              selectedProvider={selectedProvider}
              selectedModelName={selectedModelName}
              onChange={handleModelSelection}
              onOpenSettings={() => navigate("/settings")}
            />
            <MemoryPanel
              memories={memoriesQuery.data ?? []}
              onCreate={(content) => createMemoryMutation.mutate(content)}
              onDelete={(memoryId) => deleteMemoryMutation.mutate(memoryId)}
            />
          </div>
        </GlassPanel>
      </div>

      <GlassModal open={sidebarOpen} title="对话列表" onClose={() => setSidebarOpen(false)} variant="sheet">
        {sidebarContent}
      </GlassModal>

      <GlassModal open={mobileInspectorOpen} title="模型与记忆" onClose={() => setMobileInspectorOpen(false)} variant="sheet">
        <div className="space-y-4 xl:hidden">
          <ModelPicker
            groups={providerGroups}
            selectedProvider={selectedProvider}
            selectedModelName={selectedModelName}
            onChange={handleModelSelection}
            onOpenSettings={() => {
              setMobileInspectorOpen(false);
              navigate("/settings");
            }}
          />
          <MemoryPanel
            memories={memoriesQuery.data ?? []}
            onCreate={(content) => createMemoryMutation.mutate(content)}
            onDelete={(memoryId) => deleteMemoryMutation.mutate(memoryId)}
          />
        </div>
      </GlassModal>
    </div>
  );
}
