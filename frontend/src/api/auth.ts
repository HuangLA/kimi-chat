import { apiClient } from "@/api/client";
import type { AuthResponse, User } from "@/types";

export async function login(username: string, password: string) {
  const response = await apiClient.post<AuthResponse>("/auth/login", { username, password });
  return response.data;
}

export async function register(username: string, password: string) {
  const response = await apiClient.post<AuthResponse>("/auth/register", { username, password });
  return response.data;
}

export async function fetchCurrentUser() {
  const response = await apiClient.get<User>("/auth/me");
  return response.data;
}

