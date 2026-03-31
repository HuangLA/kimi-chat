export interface User {
  id: string;
  username: string;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: "bearer";
  user: User;
}

export interface Conversation {
  id: string;
  title: string;
  provider: string;
  model_name: string;
  created_at: string;
  updated_at: string;
  message_count: number;
  last_message_preview: string | null;
}

export interface ChatMessage {
  id: string;
  role: "system" | "user" | "assistant";
  content: string;
  provider?: string | null;
  model_name?: string | null;
  created_at: string;
}

export interface Memory {
  id: string;
  content: string;
  category: string;
  extracted_from?: string | null;
  created_at: string;
}

export interface ModelDescriptor {
  id: string;
  provider: string;
  label: string;
  description: string;
  available: boolean;
  is_default: boolean;
}

export interface ProviderGroup {
  provider: string;
  title: string;
  models: ModelDescriptor[];
}

export interface ProviderModeSetting {
  mode: string;
  label: string;
  description: string;
  kind: "api_key" | "local_cli";
  requires_secret: boolean;
  placeholder?: string | null;
  connected: boolean;
  available: boolean;
  configured_by_user: boolean;
  masked_secret?: string | null;
  status_text: string;
  using_server_fallback?: boolean;
}

export interface ProviderSetting {
  provider: string;
  title: string;
  description: string;
  configured: boolean;
  auth_modes: ProviderModeSetting[];
  models: ModelDescriptor[];
}

export interface ChatRequestPayload {
  conversation_id: string;
  content: string;
  provider: string;
  model_name: string;
}

export interface ProviderModeUpdatePayload {
  api_key?: string | null;
  use_server_fallback?: boolean;
}
