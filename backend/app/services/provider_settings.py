from __future__ import annotations

import base64
import hashlib
from dataclasses import dataclass

from cryptography.fernet import Fernet
from sqlalchemy import Select, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import ProviderCredential
from app.services.kimi_cli import kimi_cli_service


@dataclass(frozen=True)
class AuthModeSpec:
    id: str
    label: str
    description: str
    kind: str
    requires_secret: bool = False
    placeholder: str | None = None
    env_key: str | None = None


@dataclass(frozen=True)
class ModelSpec:
    id: str
    label: str
    description: str
    stream_kind: str
    auth_modes: tuple[str, ...]
    api_model: str | None = None
    api_base_url: str | None = None


@dataclass(frozen=True)
class ProviderSpec:
    id: str
    title: str
    description: str
    auth_modes: tuple[AuthModeSpec, ...]
    models: tuple[ModelSpec, ...]


@dataclass
class ResolvedModeState:
    spec: AuthModeSpec
    configured_by_user: bool
    secret: str | None
    connected: bool
    available: bool
    masked_secret: str | None
    status_text: str
    using_server_fallback: bool = False


PROVIDER_SPECS: tuple[ProviderSpec, ...] = (
    ProviderSpec(
        id="kimi",
        title="Kimi",
        description="同一个 Kimi provider 里同时支持开放平台模型，以及基于官方 Kimi CLI 的 coding agent 模型。",
        auth_modes=(
            AuthModeSpec(
                id="moonshot_api_key",
                label="开放平台 API Key",
                description="接入 Kimi 开放平台，启用 K2.5 / K2 / K2 Thinking。",
                kind="api_key",
                requires_secret=True,
                placeholder="sk-...",
                env_key="moonshot_api_key",
            ),
            AuthModeSpec(
                id="kimi_code_cli",
                label="Kimi Code Key + CLI",
                description="使用本机 Kimi CLI 运行 Kimi for Coding，适合 coding agent 场景。",
                kind="local_cli",
                requires_secret=True,
                placeholder="sk-kimi-...",
                env_key="kimi_code_api_key",
            ),
        ),
        models=(
            ModelSpec(
                id="kimi-k2.5",
                label="Kimi K2.5",
                description="Kimi 当前更智能的通用模型，支持视觉与文本输入，适合复杂问题和多模态场景。",
                stream_kind="compatible_api",
                auth_modes=("moonshot_api_key",),
                api_model="kimi-k2.5",
                api_base_url="https://api.moonshot.cn/v1",
            ),
            ModelSpec(
                id="kimi-k2",
                label="Kimi K2",
                description="偏代码与 agent 任务的强力基础模型，适合工程协作与自动化开发。",
                stream_kind="compatible_api",
                auth_modes=("moonshot_api_key",),
                api_model="kimi-k2",
                api_base_url="https://api.moonshot.cn/v1",
            ),
            ModelSpec(
                id="kimi-k2-thinking",
                label="Kimi K2 Thinking",
                description="偏深度推理与多步工具调用的思考模型，适合复杂分析任务。",
                stream_kind="compatible_api",
                auth_modes=("moonshot_api_key",),
                api_model="kimi-k2-thinking",
                api_base_url="https://api.moonshot.cn/v1",
            ),
            ModelSpec(
                id="kimi-for-coding",
                label="Kimi for Coding",
                description="通过官方 Kimi CLI 运行的 coding agent 模型，适合代码生成、修改与工程协作。",
                stream_kind="kimi_cli",
                auth_modes=("kimi_code_cli",),
                api_model="kimi-for-coding",
            ),
        ),
    ),
)


class ProviderSettingsService:
    def __init__(self) -> None:
        secret_seed = settings.credential_encryption_secret or settings.jwt_secret_key or "kimi-chat"
        fernet_key = base64.urlsafe_b64encode(hashlib.sha256(secret_seed.encode("utf-8")).digest())
        self._fernet = Fernet(fernet_key)

    def list_provider_settings(self, db: Session, user_id: str) -> list[dict[str, object]]:
        credential_map = self._credential_map(db, user_id)
        default_pair = self._default_pair(db, user_id, allow_env_fallback=False)
        groups: list[dict[str, object]] = []

        for provider_spec in PROVIDER_SPECS:
            mode_states = self._resolve_mode_states(provider_spec, credential_map, allow_env_fallback=True)
            models = [
                {
                    "id": model.id,
                    "provider": provider_spec.id,
                    "label": model.label,
                    "description": model.description,
                    "available": self._model_available(model, mode_states),
                    "is_default": default_pair == (provider_spec.id, model.id),
                }
                for model in provider_spec.models
            ]
            groups.append(
                {
                    "provider": provider_spec.id,
                    "title": provider_spec.title,
                    "description": provider_spec.description,
                    "configured": any(state.connected for state in mode_states.values()),
                    "auth_modes": [
                        {
                            "mode": state.spec.id,
                            "label": state.spec.label,
                            "description": state.spec.description,
                            "kind": state.spec.kind,
                            "requires_secret": state.spec.requires_secret,
                            "placeholder": state.spec.placeholder,
                            "connected": state.connected,
                            "available": state.available,
                            "configured_by_user": state.configured_by_user,
                            "masked_secret": state.masked_secret,
                            "status_text": state.status_text,
                            "using_server_fallback": state.using_server_fallback,
                        }
                        for state in mode_states.values()
                    ],
                    "models": models,
                }
            )

        return groups

    def list_available_model_groups(self, db: Session, user_id: str) -> list[dict[str, object]]:
        credential_map = self._credential_map(db, user_id)
        default_pair = self._default_pair(db, user_id, allow_env_fallback=False)
        groups: list[dict[str, object]] = []

        for provider_spec in PROVIDER_SPECS:
            mode_states = self._resolve_mode_states(provider_spec, credential_map, allow_env_fallback=False)
            available_models = []
            for model in provider_spec.models:
                if not self._model_available(model, mode_states):
                    continue
                available_models.append(
                    {
                        "id": model.id,
                        "provider": provider_spec.id,
                        "label": model.label,
                        "description": model.description,
                        "available": True,
                        "is_default": default_pair == (provider_spec.id, model.id),
                    }
                )

            if available_models:
                groups.append({"provider": provider_spec.id, "title": provider_spec.title, "models": available_models})

        return groups

    def resolve_model_for_user(
        self,
        db: Session,
        user_id: str,
        provider: str | None,
        model_name: str | None,
    ) -> tuple[str, dict[str, object], str | None]:
        credential_map = self._credential_map(db, user_id)
        provider_spec = self._provider_spec(provider) if provider else None
        if provider and provider_spec is None:
            raise ValueError(f"Unsupported provider: {provider}")

        if provider_spec and model_name:
            model = self._model_spec(provider_spec, model_name)
            if not model:
                raise ValueError(f"Unsupported model: {provider_spec.id}/{model_name}")
            mode_id, secret = self._resolve_model_auth(provider_spec, model, credential_map, allow_env_fallback=False)
            return provider_spec.id, self._model_payload(provider_spec, model), secret if mode_id else None

        if provider_spec and not model_name:
            available_model = self._first_available_model(provider_spec, credential_map, allow_env_fallback=False)
            if not available_model:
                raise ValueError(f"{provider_spec.title} 当前不可用，请先在设置里完成连接。")
            mode_id, secret = self._resolve_model_auth(provider_spec, available_model, credential_map, allow_env_fallback=False)
            return provider_spec.id, self._model_payload(provider_spec, available_model), secret if mode_id else None

        for candidate_provider in PROVIDER_SPECS:
            available_model = self._first_available_model(candidate_provider, credential_map, allow_env_fallback=False)
            if not available_model:
                continue
            _, secret = self._resolve_model_auth(candidate_provider, available_model, credential_map, allow_env_fallback=False)
            return candidate_provider.id, self._model_payload(candidate_provider, available_model), secret

        raise ValueError("当前账号还没有可用模型，请先在设置中连接至少一个 provider。")

    def upsert_provider_mode(
        self,
        db: Session,
        *,
        user_id: str,
        provider: str,
        auth_mode: str,
        api_key: str | None,
        use_server_fallback: bool = False,
    ) -> dict[str, object]:
        provider_spec = self._provider_spec(provider)
        if provider_spec is None:
            raise ValueError(f"Unsupported provider: {provider}")
        mode_spec = self._auth_mode_spec(provider_spec, auth_mode)

        secret = (api_key or "").strip()
        server_secret = str(getattr(settings, mode_spec.env_key, "") or "") if mode_spec.env_key else ""

        if mode_spec.requires_secret and not use_server_fallback and not secret:
            raise ValueError("请填写有效的 API Key。")
        if mode_spec.requires_secret and use_server_fallback and not server_secret:
            raise ValueError("服务器当前没有可复用的内置 Key，请改为填写你自己的 Key。")
        if mode_spec.requires_secret and secret:
            self._validate_secret_for_mode(mode_spec.id, secret)

        stmt: Select[tuple[ProviderCredential]] = select(ProviderCredential).where(
            ProviderCredential.user_id == user_id,
            ProviderCredential.provider == provider,
            ProviderCredential.auth_mode == auth_mode,
        )
        record = db.scalar(stmt)
        if not record:
            record = ProviderCredential(user_id=user_id, provider=provider, auth_mode=auth_mode)

        record.enabled = True
        if mode_spec.requires_secret and secret:
            record.secret_encrypted = self._encrypt(secret)
        else:
            record.secret_encrypted = None
        db.add(record)
        db.commit()

        return next(item for item in self.list_provider_settings(db, user_id) if item["provider"] == provider)

    def delete_provider_mode(self, db: Session, *, user_id: str, provider: str, auth_mode: str) -> None:
        provider_spec = self._provider_spec(provider)
        if provider_spec is None:
            raise ValueError(f"Unsupported provider: {provider}")
        self._auth_mode_spec(provider_spec, auth_mode)

        stmt = select(ProviderCredential).where(
            ProviderCredential.user_id == user_id,
            ProviderCredential.provider == provider,
            ProviderCredential.auth_mode == auth_mode,
        )
        record = db.scalar(stmt)
        if not record:
            return
        db.delete(record)
        db.commit()

    def _default_pair(self, db: Session, user_id: str, *, allow_env_fallback: bool) -> tuple[str, str] | None:
        credential_map = self._credential_map(db, user_id)

        default_provider = self._provider_spec(settings.default_provider)
        if default_provider:
            default_model = self._model_spec(default_provider, settings.default_model)
            if default_model:
                try:
                    self._resolve_model_auth(default_provider, default_model, credential_map, allow_env_fallback=allow_env_fallback)
                    return default_provider.id, default_model.id
                except ValueError:
                    pass

        for provider_spec in PROVIDER_SPECS:
            available_model = self._first_available_model(provider_spec, credential_map, allow_env_fallback=allow_env_fallback)
            if available_model:
                return provider_spec.id, available_model.id
        return None

    def _credential_map(self, db: Session, user_id: str) -> dict[tuple[str, str], ProviderCredential]:
        stmt = select(ProviderCredential).where(ProviderCredential.user_id == user_id)
        records = list(db.scalars(stmt).all())
        return {(record.provider, record.auth_mode): record for record in records if record.enabled}

    def _resolve_mode_states(
        self,
        provider_spec: ProviderSpec,
        credential_map: dict[tuple[str, str], ProviderCredential],
        *,
        allow_env_fallback: bool,
    ) -> dict[str, ResolvedModeState]:
        states: dict[str, ResolvedModeState] = {}
        for mode_spec in provider_spec.auth_modes:
            record = credential_map.get((provider_spec.id, mode_spec.id))
            configured_by_user = record is not None
            saved_secret = self._decrypt(record.secret_encrypted) if record and record.secret_encrypted else None
            server_secret = str(getattr(settings, mode_spec.env_key, "") or "") if mode_spec.env_key else ""
            secret = saved_secret
            using_server_fallback = False
            if not secret and server_secret and (allow_env_fallback or configured_by_user):
                secret = server_secret
                using_server_fallback = True
            connected = configured_by_user if not mode_spec.requires_secret else bool(secret)
            available, status_text = self._availability_for_mode(
                provider_spec.id,
                mode_spec,
                configured_by_user,
                secret,
                using_server_fallback=using_server_fallback,
                has_saved_secret=bool(saved_secret),
            )
            states[mode_spec.id] = ResolvedModeState(
                spec=mode_spec,
                configured_by_user=configured_by_user,
                secret=secret,
                connected=connected,
                available=available,
                masked_secret=self._mask_secret(secret) if secret else None,
                status_text=status_text,
                using_server_fallback=using_server_fallback,
            )
        return states

    def _availability_for_mode(
        self,
        provider: str,
        mode_spec: AuthModeSpec,
        configured_by_user: bool,
        secret: str | None,
        *,
        using_server_fallback: bool,
        has_saved_secret: bool,
    ) -> tuple[bool, str]:
        if settings.mock_llm or not settings.enable_real_llm:
            if mode_spec.requires_secret:
                if secret:
                    return True, "当前处于 Mock 模式，已按已保存凭据启用。"
                return False, "尚未配置对应的 API Key。"

            if configured_by_user:
                return True, "当前处于 Mock 模式，已按已启用的本机模式接通。"
            return False, "尚未启用当前接入方式。"

        if mode_spec.id == "moonshot_api_key":
            if secret:
                if using_server_fallback and configured_by_user and not has_saved_secret:
                    return True, "当前账号正在使用服务器内置开放平台 Key。"
                if using_server_fallback and not configured_by_user:
                    return True, "服务器已配置开放平台 Key。点击“使用服务器内置 Key”后，聊天页就会显示这些模型。"
                return True, "开放平台 Key 已就绪。"
            return False, "尚未配置开放平台 API Key。"

        if mode_spec.id == "kimi_code_cli":
            if not secret:
                return False, "尚未配置 Kimi Code Key。"
            if not settings.kimi_cli_enabled:
                return False, "已保存 Key，但服务器未启用 Kimi CLI 集成。"
            if not settings.kimi_cli_auto_approve:
                return False, "已保存 Key，但当前未开启 Kimi CLI 自动批准模式。"
            if not kimi_cli_service.resolve_command():
                return False, "已保存 Key，但未检测到 Kimi CLI。"
            if using_server_fallback and configured_by_user and not has_saved_secret:
                return True, "当前账号正在使用服务器内置 Kimi Code Key，Kimi CLI 已就绪。"
            if using_server_fallback and not configured_by_user:
                return True, "服务器上的 Kimi CLI 已就绪。点击“使用服务器内置 Key”后，聊天页就会显示 Kimi for Coding。"
            return True, "Kimi CLI 已就绪。"

        return False, "当前模式不可用。"

    def _validate_secret_for_mode(self, auth_mode: str, secret: str) -> None:
        if auth_mode == "moonshot_api_key" and secret.startswith("sk-kimi-"):
            raise ValueError(
                "你填写的是 Kimi Code Key，不是开放平台 API Key。"
                " `Kimi K2.5 / K2 / K2 Thinking` 需要填写开放平台 Key；"
                " `Kimi for Coding` 才使用 `Kimi Code Key + CLI`。"
            )

        if auth_mode == "kimi_code_cli" and not secret.startswith("sk-kimi-"):
            raise ValueError(
                "`Kimi Code Key + CLI` 需要 `sk-kimi-` 开头的 Key。"
                " 如果你要使用 `Kimi K2.5 / K2 / K2 Thinking`，请把这个 Key 填到“开放平台 API Key”之外的正确位置。"
            )

    def _resolve_model_auth(
        self,
        provider_spec: ProviderSpec,
        model: ModelSpec,
        credential_map: dict[tuple[str, str], ProviderCredential],
        *,
        allow_env_fallback: bool,
    ) -> tuple[str, str | None]:
        mode_states = self._resolve_mode_states(provider_spec, credential_map, allow_env_fallback=allow_env_fallback)
        for mode_id in model.auth_modes:
            state = mode_states.get(mode_id)
            if state and state.available:
                return mode_id, state.secret
        raise ValueError(f"{provider_spec.title} / {model.label} 当前不可用，请先在设置里完成连接。")

    def _first_available_model(
        self,
        provider_spec: ProviderSpec,
        credential_map: dict[tuple[str, str], ProviderCredential],
        *,
        allow_env_fallback: bool,
    ) -> ModelSpec | None:
        mode_states = self._resolve_mode_states(provider_spec, credential_map, allow_env_fallback=allow_env_fallback)
        for model in provider_spec.models:
            if self._model_available(model, mode_states):
                return model
        return None

    def _model_available(self, model: ModelSpec, mode_states: dict[str, ResolvedModeState]) -> bool:
        return any(mode_states.get(mode_id) and mode_states[mode_id].available for mode_id in model.auth_modes)

    def _provider_spec(self, provider: str | None) -> ProviderSpec | None:
        if provider is None:
            return None
        return next((item for item in PROVIDER_SPECS if item.id == provider), None)

    def _auth_mode_spec(self, provider_spec: ProviderSpec, auth_mode: str) -> AuthModeSpec:
        mode = next((item for item in provider_spec.auth_modes if item.id == auth_mode), None)
        if not mode:
            raise ValueError(f"Unsupported auth mode: {provider_spec.id}/{auth_mode}")
        return mode

    def _model_spec(self, provider_spec: ProviderSpec, model_name: str) -> ModelSpec | None:
        return next((item for item in provider_spec.models if item.id == model_name), None)

    def _model_payload(self, provider_spec: ProviderSpec, model: ModelSpec) -> dict[str, object]:
        return {
            "id": model.id,
            "provider": provider_spec.id,
            "label": model.label,
            "description": model.description,
            "stream_kind": model.stream_kind,
            "api_model": model.api_model,
            "api_base_url": model.api_base_url,
        }

    def _encrypt(self, value: str) -> str:
        return self._fernet.encrypt(value.encode("utf-8")).decode("utf-8")

    def _decrypt(self, value: str | None) -> str | None:
        if not value:
            return None
        return self._fernet.decrypt(value.encode("utf-8")).decode("utf-8")

    def _mask_secret(self, value: str) -> str:
        compact = value.strip()
        if len(compact) <= 8:
            return "已保存"
        return f"{compact[:6]}...{compact[-4:]}"


provider_settings_service = ProviderSettingsService()
