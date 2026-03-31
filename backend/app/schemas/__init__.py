from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

MessageRole = Literal["system", "user", "assistant"]


class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=64)
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    username: str
    password: str


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    username: str
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead


class ConversationCreate(BaseModel):
    title: str | None = Field(default=None, max_length=160)
    provider: str | None = None
    model_name: str | None = None


class ConversationUpdate(BaseModel):
    title: str = Field(min_length=1, max_length=160)


class MessageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    role: MessageRole
    content: str
    provider: str | None = None
    model_name: str | None = None
    created_at: datetime


class ConversationRead(BaseModel):
    id: str
    title: str
    provider: str
    model_name: str
    created_at: datetime
    updated_at: datetime
    message_count: int = 0
    last_message_preview: str | None = None


class ChatRequest(BaseModel):
    conversation_id: str
    content: str = Field(min_length=1, max_length=6000)
    provider: str | None = None
    model_name: str | None = None


class MemoryCreate(BaseModel):
    content: str = Field(min_length=2, max_length=255)
    category: str = Field(default="manual", max_length=32)


class MemoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    content: str
    category: str
    extracted_from: str | None = None
    created_at: datetime


class ModelDescriptor(BaseModel):
    id: str
    provider: str
    label: str
    description: str
    available: bool
    is_default: bool = False


class ProviderGroup(BaseModel):
    provider: str
    title: str
    models: list[ModelDescriptor]


class ProviderModeUpdate(BaseModel):
    api_key: str | None = Field(default=None, max_length=512)
    use_server_fallback: bool = False


class ProviderModeRead(BaseModel):
    mode: str
    label: str
    description: str
    kind: Literal["api_key", "local_cli"]
    requires_secret: bool = False
    placeholder: str | None = None
    connected: bool
    available: bool
    configured_by_user: bool
    masked_secret: str | None = None
    status_text: str
    using_server_fallback: bool = False


class ProviderSettingRead(BaseModel):
    provider: str
    title: str
    description: str
    configured: bool
    auth_modes: list[ProviderModeRead]
    models: list[ModelDescriptor]
