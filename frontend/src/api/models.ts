import { apiClient } from "@/api/client";
import type { ProviderGroup } from "@/types";

export async function listModels() {
  const response = await apiClient.get<ProviderGroup[]>("/models");
  return response.data;
}

