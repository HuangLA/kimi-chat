import { apiClient } from "@/api/client";
import type { ChatMessage, Conversation } from "@/types";

export async function listConversations() {
  const response = await apiClient.get<Conversation[]>("/conversations");
  return response.data;
}

export async function createConversation(title?: string, provider?: string, modelName?: string) {
  const response = await apiClient.post<Conversation>("/conversations", {
    title,
    provider,
    model_name: modelName,
  });
  return response.data;
}

export async function renameConversation(conversationId: string, title: string) {
  const response = await apiClient.put<Conversation>(`/conversations/${conversationId}`, { title });
  return response.data;
}

export async function deleteConversation(conversationId: string) {
  await apiClient.delete(`/conversations/${conversationId}`);
}

export async function fetchConversationMessages(conversationId: string) {
  const response = await apiClient.get<ChatMessage[]>(`/conversations/${conversationId}/messages`);
  return response.data;
}
