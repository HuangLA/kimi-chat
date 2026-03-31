import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ChatMessage, Conversation, ProviderGroup } from "@/types";

interface ChatState {
  conversations: Conversation[];
  messagesByConversation: Record<string, ChatMessage[]>;
  activeConversationId: string | null;
  providerGroups: ProviderGroup[];
  selectedProvider: string;
  selectedModelName: string;
  isStreaming: boolean;
  resetWorkspace: () => void;
  setConversations: (conversations: Conversation[]) => void;
  upsertConversation: (conversation: Conversation) => void;
  removeConversation: (conversationId: string) => void;
  setMessages: (conversationId: string, messages: ChatMessage[]) => void;
  appendOptimisticUserMessage: (conversationId: string, content: string) => void;
  startAssistantDraft: (conversationId: string) => void;
  appendAssistantDelta: (conversationId: string, delta: string) => void;
  replaceAssistantDraft: (conversationId: string, message: ChatMessage) => void;
  cancelAssistantDraft: (conversationId: string) => void;
  clearAssistantDraft: (conversationId: string) => void;
  setActiveConversationId: (conversationId: string | null) => void;
  setProviderGroups: (groups: ProviderGroup[]) => void;
  setModelSelection: (provider: string, modelName: string) => void;
  setStreaming: (isStreaming: boolean) => void;
}

const DRAFT_MESSAGE_ID = "__draft_assistant__";

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      conversations: [],
      messagesByConversation: {},
      activeConversationId: null,
      providerGroups: [],
      selectedProvider: "",
      selectedModelName: "",
      isStreaming: false,
      resetWorkspace: () =>
        set({
          conversations: [],
          messagesByConversation: {},
          activeConversationId: null,
          providerGroups: [],
          selectedProvider: "",
          selectedModelName: "",
          isStreaming: false,
        }),
      setConversations: (conversations) => set({ conversations }),
      upsertConversation: (conversation) =>
        set((state) => {
          const existingIndex = state.conversations.findIndex((item) => item.id === conversation.id);
          if (existingIndex === -1) {
            return { conversations: [conversation, ...state.conversations] };
          }
          const next = [...state.conversations];
          next[existingIndex] = conversation;
          return { conversations: next.sort((a, b) => b.updated_at.localeCompare(a.updated_at)) };
        }),
      removeConversation: (conversationId) =>
        set((state) => {
          const remainingConversations = state.conversations.filter((item) => item.id !== conversationId);
          return {
            conversations: remainingConversations,
            messagesByConversation: Object.fromEntries(
              Object.entries(state.messagesByConversation).filter(([key]) => key !== conversationId),
            ),
            activeConversationId:
              state.activeConversationId === conversationId
                ? remainingConversations[0]?.id ?? null
                : state.activeConversationId,
          };
        }),
      setMessages: (conversationId, messages) =>
        set((state) => ({
          messagesByConversation: {
            ...state.messagesByConversation,
            [conversationId]: messages,
          },
        })),
      appendOptimisticUserMessage: (conversationId, content) =>
        set((state) => ({
          messagesByConversation: {
            ...state.messagesByConversation,
            [conversationId]: [
              ...(state.messagesByConversation[conversationId] ?? []),
              {
                id: `temp-user-${Date.now()}`,
                role: "user",
                content,
                created_at: new Date().toISOString(),
              },
            ],
          },
        })),
      startAssistantDraft: (conversationId) =>
        set((state) => {
          const withoutDraft = (state.messagesByConversation[conversationId] ?? []).filter(
            (message) => message.id !== DRAFT_MESSAGE_ID,
          );
          return {
            messagesByConversation: {
              ...state.messagesByConversation,
              [conversationId]: [
                ...withoutDraft,
                {
                  id: DRAFT_MESSAGE_ID,
                  role: "assistant",
                  content: "",
                  created_at: new Date().toISOString(),
                },
              ],
            },
          };
        }),
      appendAssistantDelta: (conversationId, delta) =>
        set((state) => ({
          messagesByConversation: {
            ...state.messagesByConversation,
            [conversationId]: (state.messagesByConversation[conversationId] ?? []).map((message) =>
              message.id === DRAFT_MESSAGE_ID ? { ...message, content: `${message.content}${delta}` } : message,
            ),
          },
        })),
      replaceAssistantDraft: (conversationId, message) =>
        set((state) => ({
          messagesByConversation: {
            ...state.messagesByConversation,
            [conversationId]: (state.messagesByConversation[conversationId] ?? []).map((item) =>
              item.id === DRAFT_MESSAGE_ID ? message : item,
            ),
          },
        })),
      cancelAssistantDraft: (conversationId) =>
        set((state) => {
          const currentMessages = state.messagesByConversation[conversationId] ?? [];
          return {
            messagesByConversation: {
              ...state.messagesByConversation,
              [conversationId]: currentMessages.map((item) => {
                if (item.id !== DRAFT_MESSAGE_ID) {
                  return item;
                }
                const content = item.content.trim()
                  ? `${item.content}\n\n[已取消本次回复]`
                  : "已取消本次回复。";
                return {
                  ...item,
                  id: `assistant-cancelled-${Date.now()}`,
                  content,
                  created_at: new Date().toISOString(),
                };
              }),
            },
          };
        }),
      clearAssistantDraft: (conversationId) =>
        set((state) => ({
          messagesByConversation: {
            ...state.messagesByConversation,
            [conversationId]: (state.messagesByConversation[conversationId] ?? []).filter(
              (message) => message.id !== DRAFT_MESSAGE_ID,
            ),
          },
        })),
      setActiveConversationId: (conversationId) => set({ activeConversationId: conversationId }),
      setProviderGroups: (groups) => {
        const { selectedProvider, selectedModelName } = get();
        const selectedStillExists = groups
          .flatMap((group) => group.models)
          .find((model) => model.provider === selectedProvider && model.id === selectedModelName);
        const active = groups.flatMap((group) => group.models).find((model) => model.is_default) ?? groups[0]?.models[0];
        set({
          providerGroups: groups,
          selectedProvider: selectedStillExists?.provider ?? active?.provider ?? "",
          selectedModelName: selectedStillExists?.id ?? active?.id ?? "",
        });
      },
      setModelSelection: (provider, modelName) =>
        set({
          selectedProvider: provider,
          selectedModelName: modelName,
        }),
      setStreaming: (isStreaming) => set({ isStreaming }),
    }),
    {
      name: "kimi-chat-ui",
      partialize: (state) => ({
        selectedProvider: state.selectedProvider,
        selectedModelName: state.selectedModelName,
      }),
    },
  ),
);
