from __future__ import annotations

import asyncio
import json
from typing import AsyncGenerator

import httpx

from app.core.config import settings
from app.services.errors import LLMProviderError
from app.services.kimi_cli import kimi_cli_service


class LLMService:
    async def stream_reply(
        self,
        provider: str,
        model_info: dict[str, object],
        messages: list[dict[str, str]],
        memory_context: list[str],
        session_id: str,
        api_key: str | None = None,
    ) -> AsyncGenerator[str, None]:
        if settings.enable_real_llm and not settings.mock_llm:
            stream_kind = str(model_info["stream_kind"])
            if stream_kind == "kimi_cli":
                prompt = self._messages_to_cli_prompt(messages)
                async for chunk in kimi_cli_service.stream_reply(
                    session_id=session_id,
                    prompt=prompt,
                    model_name=str(model_info["id"]),
                    api_key=api_key,
                ):
                    yield chunk
            elif stream_kind == "compatible_api":
                async for chunk in self._stream_via_compatible_api(model_info, messages, api_key):
                    yield chunk
            else:
                raise LLMProviderError("未识别的模型流式接入方式。")
            return

        response = self._build_mock_reply(provider, str(model_info["label"]), messages, memory_context)
        for piece in self._chunk_text(response, 18):
            await asyncio.sleep(0.01)
            yield piece

    async def _stream_via_compatible_api(
        self,
        model_info: dict[str, object],
        messages: list[dict[str, str]],
        api_key: str | None,
    ) -> AsyncGenerator[str, None]:
        if not api_key:
            raise LLMProviderError("当前模型缺少对应的 API Key。")

        base_url = str(model_info["api_base_url"]).rstrip("/")
        payload = {
            "model": str(model_info["api_model"]),
            "messages": messages,
            "stream": True,
        }
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }

        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(90.0, read=90.0)) as client:
                async with client.stream(
                    "POST",
                    f"{base_url}/chat/completions",
                    headers=headers,
                    json=payload,
                ) as response:
                    if response.status_code >= 400:
                        detail = await response.aread()
                        raise LLMProviderError(
                            self._format_compatible_api_error(
                                detail.decode("utf-8", errors="ignore"),
                                model_info,
                                response.status_code,
                            )
                        )

                    async for line in response.aiter_lines():
                        if not line or not line.startswith("data:"):
                            continue
                        data = line[5:].strip()
                        if data == "[DONE]":
                            break
                        try:
                            chunk = json.loads(data)
                        except json.JSONDecodeError:
                            continue

                        choices = chunk.get("choices") or []
                        if not choices:
                            continue
                        delta = choices[0].get("delta", {})
                        content = delta.get("content", "")
                        if isinstance(content, list):
                            text = "".join(
                                str(item.get("text", "")) for item in content if isinstance(item, dict)
                            )
                        else:
                            text = str(content)
                        if text:
                            yield text
        except LLMProviderError:
            raise
        except Exception as exc:
            raise LLMProviderError(f"兼容接口请求失败: {exc}") from exc

    def _build_mock_reply(
        self,
        provider: str,
        label: str,
        messages: list[dict[str, str]],
        memory_context: list[str],
    ) -> str:
        latest_user_message = next(
            (message["content"] for message in reversed(messages) if message["role"] == "user"),
            "",
        )
        memory_hint = f"我记得你提到过：{memory_context[0]}。" if memory_context else ""
        return (
            f"{memory_hint} 这是来自 {provider}/{label} 的演示回复。"
            f" 关于“{latest_user_message}”，我建议先明确目标，再把需求拆成 2 到 3 个可执行步骤。"
            " 如果你愿意，我也可以继续把它展开成更具体的方案。"
        ).strip()

    def _messages_to_cli_prompt(self, messages: list[dict[str, str]]) -> str:
        current_user_message = next(
            (message["content"] for message in reversed(messages) if message["role"] == "user"),
            "",
        )
        system_prompt = next(
            (message["content"] for message in messages if message["role"] == "system"),
            "",
        )
        if not system_prompt:
            return current_user_message
        return f"{system_prompt}\n\n用户请求：{current_user_message}"

    def _chunk_text(self, text: str, size: int) -> list[str]:
        return [text[index : index + size] for index in range(0, len(text), size)]

    def _format_compatible_api_error(
        self,
        raw_detail: str,
        model_info: dict[str, object],
        status_code: int,
    ) -> str:
        detail = raw_detail.strip()
        try:
            payload = json.loads(detail)
        except json.JSONDecodeError:
            return detail or f"HTTP {status_code}"

        error = payload.get("error")
        if not isinstance(error, dict):
            return detail or f"HTTP {status_code}"

        error_type = str(error.get("type") or "").strip()
        error_message = str(error.get("message") or "").strip()
        model_label = str(model_info.get("label") or model_info.get("id") or "当前模型")

        if error_type == "invalid_authentication_error":
            return (
                f"{model_label} 的开放平台 API Key 无效。"
                " 如果你现在填的是 `sk-kimi-...`，说明你把 Kimi Code Key 填到了开放平台位置。"
                " 请到设置页把 `Kimi K2.5 / K2 / K2 Thinking` 对应的 Key 改成开放平台 API Key，"
                " 或者改用 `Kimi for Coding` + `Kimi Code Key + CLI`。"
            )

        return error_message or detail or f"HTTP {status_code}"


llm_service = LLMService()
