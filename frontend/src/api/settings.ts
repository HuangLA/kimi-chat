import { apiClient } from "@/api/client";
import type { ProviderModeUpdatePayload, ProviderSetting } from "@/types";

export async function listProviderSettings() {
  const response = await apiClient.get<ProviderSetting[]>("/settings/providers");
  return response.data;
}

export async function saveProviderMode(provider: string, mode: string, payload: ProviderModeUpdatePayload = {}) {
  const response = await apiClient.put<ProviderSetting>(`/settings/providers/${provider}/modes/${mode}`, payload);
  return response.data;
}

export async function removeProviderMode(provider: string, mode: string) {
  await apiClient.delete(`/settings/providers/${provider}/modes/${mode}`);
}
