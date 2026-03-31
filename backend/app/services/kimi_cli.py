from __future__ import annotations

import asyncio
import json
import os
import shutil
from collections.abc import AsyncGenerator
from pathlib import Path

from app.core.config import settings
from app.services.errors import LLMProviderError


class KimiCLIService:
    def is_available(self) -> bool:
        return self.is_available_with_api_key(self._api_key())

    def is_available_with_api_key(self, api_key: str | None) -> bool:
        return (
            self.resolve_command() is not None
            and bool(api_key)
            and settings.kimi_cli_enabled
            and settings.kimi_cli_auto_approve
        )

    def resolve_command(self) -> str | None:
        command = settings.kimi_cli_command
        if os.path.sep in command:
            return command if Path(command).exists() else None

        resolved = shutil.which(command)
        if resolved:
            return resolved

        for candidate in (
            Path.home() / ".local" / "bin" / command,
            Path.home() / ".kimi" / "bin" / command,
            Path.home() / "bin" / command,
        ):
            if candidate.exists():
                return str(candidate)
        return None

    async def stream_reply(
        self,
        *,
        session_id: str,
        prompt: str,
        model_name: str,
        api_key: str | None = None,
    ) -> AsyncGenerator[str, None]:
        command = self.resolve_command()
        if not command:
            raise LLMProviderError("未安装 Kimi CLI。请先安装官方 CLI 并配置 `KIMI_CLI_COMMAND`。")
        if not settings.kimi_cli_enabled:
            raise LLMProviderError("当前未启用 Kimi CLI 集成。请设置 `KIMI_CLI_ENABLED=true`。")
        if not settings.kimi_cli_auto_approve:
            raise LLMProviderError(
                "Kimi CLI 的 print 模式会自动批准操作。出于安全考虑，请在受信任环境下显式设置 `KIMI_CLI_AUTO_APPROVE=true` 后再启用。"
            )
        api_key = api_key or self._api_key()
        if not api_key:
            raise LLMProviderError("未配置 Kimi Code API Key。")

        config_json = json.dumps(self._build_config(model_name, api_key), ensure_ascii=False)
        env = os.environ.copy()
        env["KIMI_SHARE_DIR"] = settings.kimi_share_dir
        env["KIMI_CLI_NO_AUTO_UPDATE"] = "1"
        env["NO_COLOR"] = "1"

        process = await asyncio.create_subprocess_exec(
            command,
            "--print",
            "--input-format=stream-json",
            "--output-format=stream-json",
            "--session",
            session_id,
            "--work-dir",
            settings.kimi_cli_work_dir,
            "--config",
            config_json,
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
            env=env,
        )

        try:
            assert process.stdin is not None
            assert process.stdout is not None

            process.stdin.write((json.dumps({"role": "user", "content": prompt}, ensure_ascii=False) + "\n").encode("utf-8"))
            await process.stdin.drain()
            process.stdin.close()

            assistant_messages: list[str] = []

            while True:
                line = await process.stdout.readline()
                if not line:
                    break
                text = line.decode("utf-8", errors="ignore").strip()
                if not text:
                    continue
                try:
                    message = json.loads(text)
                except json.JSONDecodeError:
                    continue

                if message.get("role") == "assistant":
                    content = str(message.get("content", "")).strip()
                    if content:
                        assistant_messages.append(content)
                        separator = "\n\n" if len(assistant_messages) > 1 else ""
                        yield f"{separator}{content}"

            stderr_output = ""
            if process.stderr is not None:
                stderr_output = (await process.stderr.read()).decode("utf-8", errors="ignore").strip()

            return_code = await process.wait()
            if return_code != 0 and not assistant_messages:
                raise LLMProviderError(stderr_output or f"Kimi CLI 执行失败，退出码 {return_code}")
        except asyncio.CancelledError:
            await self._terminate_process(process)
            raise

    async def _terminate_process(self, process: asyncio.subprocess.Process) -> None:
        if process.returncode is not None:
            return

        process.terminate()
        try:
            await asyncio.wait_for(process.wait(), timeout=3)
        except asyncio.TimeoutError:
            process.kill()
            await process.wait()

    def _build_config(self, model_name: str, api_key: str) -> dict[str, object]:
        base_url = settings.kimi_code_base_url.rstrip("/")
        return {
            "default_model": model_name,
            "default_thinking": False,
            "default_yolo": True,
            "providers": {
                "kimi-for-coding": {
                    "type": "kimi",
                    "base_url": base_url,
                    "api_key": api_key,
                }
            },
            "models": {
                model_name: {
                    "provider": "kimi-for-coding",
                    "model": model_name,
                    "max_context_size": 262144,
                }
            },
            "loop_control": {
                "max_steps_per_turn": settings.kimi_cli_max_steps_per_turn,
                "max_retries_per_step": 2,
                "max_ralph_iterations": 0,
                "reserved_context_size": 50000,
                "compaction_trigger_ratio": 0.85,
            },
            "services": {
                "moonshot_search": {
                    "base_url": f"{base_url}/search",
                    "api_key": api_key,
                },
                "moonshot_fetch": {
                    "base_url": f"{base_url}/fetch",
                    "api_key": api_key,
                },
            },
        }

    def _api_key(self) -> str:
        return settings.kimi_code_api_key or settings.moonshot_api_key


kimi_cli_service = KimiCLIService()
