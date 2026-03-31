import { act } from "@testing-library/react";
import { useChatStore } from "@/stores/chatStore";

describe("chatStore", () => {
  it("clears workspace data and resets stale model selection on reset", () => {
    act(() => {
      useChatStore.setState({
        conversations: [
          {
            id: "c1",
            title: "会话 1",
            provider: "kimi",
            model_name: "kimi-for-coding",
            message_count: 2,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            last_message_preview: "hello",
          },
        ],
        messagesByConversation: {
          c1: [
            {
              id: "m1",
              role: "user",
              content: "你好",
              created_at: new Date().toISOString(),
            },
          ],
        },
        activeConversationId: "c1",
        providerGroups: [],
        selectedProvider: "kimi",
        selectedModelName: "kimi-k2.5",
        isStreaming: true,
      });
    });

    act(() => {
      useChatStore.getState().resetWorkspace();
    });

    expect(useChatStore.getState().conversations).toEqual([]);
    expect(useChatStore.getState().messagesByConversation).toEqual({});
    expect(useChatStore.getState().activeConversationId).toBeNull();
    expect(useChatStore.getState().providerGroups).toEqual([]);
    expect(useChatStore.getState().isStreaming).toBe(false);
    expect(useChatStore.getState().selectedProvider).toBe("");
    expect(useChatStore.getState().selectedModelName).toBe("");
  });

  it("marks the draft reply as cancelled without removing existing partial text", () => {
    act(() => {
      useChatStore.setState({
        conversations: [],
        messagesByConversation: {
          c1: [
            {
              id: "__draft_assistant__",
              role: "assistant",
              content: "已经生成了一半",
              created_at: new Date().toISOString(),
            },
          ],
        },
        activeConversationId: "c1",
        providerGroups: [],
        selectedProvider: "kimi",
        selectedModelName: "kimi-for-coding",
        isStreaming: true,
      });
    });

    act(() => {
      useChatStore.getState().cancelAssistantDraft("c1");
    });

    const [message] = useChatStore.getState().messagesByConversation.c1;
    expect(message.id.startsWith("assistant-cancelled-")).toBe(true);
    expect(message.content).toContain("已经生成了一半");
    expect(message.content).toContain("已取消本次回复");
  });
});
