from __future__ import annotations

import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import Memory


MEMORY_PATTERNS: tuple[tuple[str, re.Pattern[str], str], ...] = (
    ("preference", re.compile(r"我(?:很)?喜欢(?P<value>[^，。！？\n]{1,40})"), "用户喜欢{value}"),
    ("preference", re.compile(r"我偏好(?P<value>[^，。！？\n]{1,40})"), "用户偏好{value}"),
    ("profile", re.compile(r"我是(?P<value>[^，。！？\n]{1,40})"), "用户是{value}"),
    ("goal", re.compile(r"我想(?:要|学|做)(?P<value>[^，。！？\n]{1,40})"), "用户想{value}"),
)


class MemoryService:
    def normalize(self, content: str) -> str:
        return re.sub(r"\s+", " ", content.strip().lower())

    def list_memories(self, db: Session, user_id: str) -> list[Memory]:
        stmt = select(Memory).where(Memory.user_id == user_id).order_by(Memory.created_at.desc())
        return list(db.scalars(stmt).all())

    def create_memory(
        self,
        db: Session,
        user_id: str,
        content: str,
        category: str = "manual",
        extracted_from: str | None = None,
    ) -> Memory:
        normalized = self.normalize(content)
        existing = db.scalar(
            select(Memory).where(
                Memory.user_id == user_id,
                Memory.normalized_content == normalized,
            )
        )
        if existing:
            existing.category = category
            existing.extracted_from = extracted_from or existing.extracted_from
            db.add(existing)
            db.commit()
            db.refresh(existing)
            return existing

        memory = Memory(
            user_id=user_id,
            content=content.strip(),
            normalized_content=normalized,
            category=category,
            extracted_from=extracted_from,
        )
        db.add(memory)
        db.commit()
        db.refresh(memory)
        self.trim_memories(db, user_id)
        return memory

    def delete_memory(self, db: Session, user_id: str, memory_id: str) -> bool:
        memory = db.scalar(select(Memory).where(Memory.id == memory_id, Memory.user_id == user_id))
        if not memory:
            return False
        db.delete(memory)
        db.commit()
        return True

    def build_memory_context(self, memories: list[Memory]) -> list[str]:
        return [memory.content for memory in memories[: settings.memory_limit]]

    def ingest_text(self, db: Session, user_id: str, text: str, source: str) -> list[Memory]:
        if self.looks_like_pii(text):
            return []

        created: list[Memory] = []
        for category, pattern, template in MEMORY_PATTERNS:
            for match in pattern.finditer(text):
                value = match.group("value").strip()
                if len(value) < 2:
                    continue
                memory = self.create_memory(
                    db=db,
                    user_id=user_id,
                    content=template.format(value=value),
                    category=category,
                    extracted_from=source,
                )
                created.append(memory)

        return created

    def trim_memories(self, db: Session, user_id: str) -> None:
        memories = self.list_memories(db, user_id)
        for memory in memories[settings.memory_limit :]:
            db.delete(memory)
        db.commit()

    def looks_like_pii(self, text: str) -> bool:
        if re.search(r"\b\d{11}\b", text):
            return True
        if re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", text):
            return True
        return False


memory_service = MemoryService()

