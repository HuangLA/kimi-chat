from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        enable_decoding=False,
        extra="ignore",
    )

    project_name: str = "Kimi Chat API"
    environment: str = "development"
    database_url: str = "sqlite:///./chatapp.db"
    cors_origins: list[str] = Field(
        default_factory=lambda: [
            "http://localhost",
            "http://localhost:80",
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://127.0.0.1:8000",
        ],
        alias="BACKEND_CORS_ORIGINS",
    )
    jwt_secret_key: str = "please-change-this-secret"
    credential_encryption_secret: str = ""
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 60 * 24
    default_provider: str = "kimi"
    default_model: str = "kimi-k2.5"
    kimi_code_api_key: str = ""
    kimi_code_base_url: str = "https://api.kimi.com/coding/v1"
    kimi_cli_enabled: bool = True
    kimi_cli_auto_approve: bool = False
    kimi_cli_command: str = "kimi"
    kimi_cli_work_dir: str = str(Path(__file__).resolve().parents[3])
    kimi_share_dir: str = str(Path(__file__).resolve().parents[3] / "backend" / ".kimi-share")
    kimi_cli_max_steps_per_turn: int = 20
    moonshot_api_key: str = ""
    enable_real_llm: bool = False
    mock_llm: bool = True
    auto_create_tables: bool = False
    memory_limit: int = 20
    message_window_size: int = 16

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: str | list[str]) -> list[str]:
        if isinstance(value, list):
            return value
        if not value:
            return []
        return [item.strip() for item in value.split(",") if item.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
