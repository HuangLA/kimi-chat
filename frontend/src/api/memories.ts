import { apiClient } from "@/api/client";
import type { Memory } from "@/types";

export async function listMemories() {
  const response = await apiClient.get<Memory[]>("/memories");
  return response.data;
}

export async function createMemory(content: string) {
  const response = await apiClient.post<Memory>("/memories", { content, category: "manual" });
  return response.data;
}

export async function deleteMemory(memoryId: string) {
  await apiClient.delete(`/memories/${memoryId}`);
}

