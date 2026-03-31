from __future__ import annotations

import re
from datetime import datetime, timezone

from sqlalchemy import Select, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import Conversation, Message
from app.schemas import ConversationRead


class ConversationService:
    DEFAULT_TITLE = "新对话"

    def list_conversations(self, db: Session, user_id: str, limit: int = 50, offset: int = 0) -> list[Conversation]:
        stmt: Select[tuple[Conversation]] = (
            select(Conversation)
            .where(Conversation.user_id == user_id)
            .order_by(Conversation.updated_at.desc())
            .offset(offset)
            .limit(limit)
        )
        return list(db.scalars(stmt).all())

    def get_owned_conversation(self, db: Session, conversation_id: str, user_id: str) -> Conversation | None:
        stmt = select(Conversation).where(
            Conversation.id == conversation_id,
            Conversation.user_id == user_id,
        )
        return db.scalar(stmt)

    def create_conversation(
        self,
        db: Session,
        user_id: str,
        title: str | None = None,
        provider: str | None = None,
        model_name: str | None = None,
    ) -> Conversation:
        conversation = Conversation(
            user_id=user_id,
            title=title or self.DEFAULT_TITLE,
            provider=provider or settings.default_provider,
            model_name=model_name or settings.default_model,
        )
        db.add(conversation)
        db.commit()
        db.refresh(conversation)
        return conversation

    def update_title(self, db: Session, conversation: Conversation, title: str) -> Conversation:
        conversation.title = title
        conversation.updated_at = datetime.now(timezone.utc)
        db.add(conversation)
        db.commit()
        db.refresh(conversation)
        return conversation

    def update_model_selection(self, db: Session, conversation: Conversation, provider: str, model_name: str) -> Conversation:
        conversation.provider = provider
        conversation.model_name = model_name
        conversation.updated_at = datetime.now(timezone.utc)
        db.add(conversation)
        db.commit()
        db.refresh(conversation)
        return conversation

    def delete_conversation(self, db: Session, conversation: Conversation) -> None:
        db.delete(conversation)
        db.commit()

    def list_messages(self, db: Session, conversation_id: str, limit: int = 100, offset: int = 0) -> list[Message]:
        stmt = (
            select(Message)
            .where(Message.conversation_id == conversation_id)
            .order_by(Message.created_at.asc())
            .offset(offset)
            .limit(limit)
        )
        return list(db.scalars(stmt).all())

    def add_message(
        self,
        db: Session,
        conversation: Conversation,
        role: str,
        content: str,
        provider: str | None = None,
        model_name: str | None = None,
    ) -> Message:
        message = Message(
            conversation_id=conversation.id,
            role=role,
            content=content,
            provider=provider,
            model_name=model_name,
        )
        if role == "user" and conversation.title == self.DEFAULT_TITLE:
            conversation.title = self.build_title_from_user_message(content)
        conversation.updated_at = datetime.now(timezone.utc)
        db.add(message)
        db.add(conversation)
        db.commit()
        db.refresh(message)
        return message

    def build_title_from_user_message(self, content: str) -> str:
        normalized = re.sub(r"\s+", " ", content).strip()
        if not normalized:
            return self.DEFAULT_TITLE

        segments = [segment.strip(" ，,。！？!?、；;：:") for segment in re.split(r"[。！？!?；;\n]", normalized) if segment.strip()]
        candidate = segments[0] if segments else normalized

        for prefix in ("请你", "请", "帮我", "帮忙", "麻烦你", "我想要", "我想", "我需要", "可以帮我", "能不能", "请帮我"):
            if candidate.startswith(prefix):
                candidate = candidate[len(prefix) :].strip()
                break

        candidate = re.sub(r"^(做一个|做个|写一个|写个|整理一下|整理下|总结一下|总结下)", "", candidate).strip()
        candidate = candidate.strip(" ，,。！？!?、；;：:")

        if not candidate:
            candidate = normalized[:18].strip()

        compact = candidate[:18].rstrip(" ，,。！？!?、；;：:")
        if len(candidate) > 18:
            return f"{compact}..."
        return compact or self.DEFAULT_TITLE

    def to_read_model(self, conversation: Conversation) -> ConversationRead:
        last_message = conversation.messages[-1].content if conversation.messages else None
        preview = f"{last_message[:42]}..." if last_message and len(last_message) > 45 else last_message
        return ConversationRead(
            id=conversation.id,
            title=conversation.title,
            provider=conversation.provider,
            model_name=conversation.model_name,
            created_at=conversation.created_at,
            updated_at=conversation.updated_at,
            message_count=len(conversation.messages),
            last_message_preview=preview,
        )


conversation_service = ConversationService()
