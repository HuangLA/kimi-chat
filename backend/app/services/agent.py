from __future__ import annotations

from app.core.config import settings
from app.models import Message, User


class AgentService:
    def build_system_prompt(self, user: User, memory_context: list[str]) -> str:
        lines = [
            "你是一个中文优先的专业助手。",
            "回答要准确、简洁、对用户当前任务有帮助。",
            "如果下面的用户记忆与当前问题相关，请自然使用；如果不相关，不要生硬提及。",
            f"当前用户: {user.username}",
        ]
        if memory_context:
            lines.append("用户记忆:")
            lines.extend(f"- {item}" for item in memory_context[: settings.memory_limit])
        return "\n".join(lines)

    def build_message_window(self, messages: list[Message], system_prompt: str) -> list[dict[str, str]]:
        recent_messages = messages[-settings.message_window_size :]
        prompt_messages = [{"role": "system", "content": system_prompt}]
        for message in recent_messages:
            prompt_messages.append({"role": message.role, "content": message.content})
        return prompt_messages


agent_service = AgentService()

