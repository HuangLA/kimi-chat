from __future__ import annotations

import asyncio
import json
from collections.abc import AsyncGenerator

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models import User
from app.schemas import ChatRequest, MessageRead
from app.services.agent import agent_service
from app.services.conversations import conversation_service
from app.services.llm import llm_service
from app.services.memory import memory_service
from app.services.provider_settings import provider_settings_service

router = APIRouter(prefix="/chat", tags=["chat"])


def to_sse(event: str, data: dict[str, object]) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


@router.post("/stream", summary="流式聊天响应")
async def stream_chat(
    payload: ChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> StreamingResponse:
    conversation = conversation_service.get_owned_conversation(db, payload.conversation_id, current_user.id)
    if not conversation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="对话不存在")

    try:
        provider, model_info, api_key = provider_settings_service.resolve_model_for_user(
            db,
            current_user.id,
            payload.provider or conversation.provider,
            payload.model_name or conversation.model_name,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    conversation = conversation_service.update_model_selection(db, conversation, provider, str(model_info["id"]))
    conversation_service.add_message(
        db=db,
        conversation=conversation,
        role="user",
        content=payload.content,
        provider=provider,
        model_name=str(model_info["id"]),
    )
    memory_service.ingest_text(db, current_user.id, payload.content, source=f"conversation:{conversation.id}")

    conversation = conversation_service.get_owned_conversation(db, payload.conversation_id, current_user.id)
    assert conversation is not None

    memories = memory_service.list_memories(db, current_user.id)
    memory_context = memory_service.build_memory_context(memories)
    system_prompt = agent_service.build_system_prompt(current_user, memory_context)
    prompt_messages = agent_service.build_message_window(conversation.messages, system_prompt)

    async def event_stream() -> AsyncGenerator[str, None]:
        full_response: list[str] = []
        yield to_sse(
            "meta",
            {
                "provider": provider,
                "model_name": model_info["id"],
                "conversation_id": conversation.id,
            },
        )
        try:
            async for delta in llm_service.stream_reply(
                provider,
                model_info,
                prompt_messages,
                memory_context,
                session_id=f"user-{current_user.id}-conversation-{conversation.id}",
                api_key=api_key,
            ):
                full_response.append(delta)
                yield to_sse("chunk", {"delta": delta})
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            yield to_sse("error", {"message": str(exc)})
            return

        assistant_message = conversation_service.add_message(
            db=db,
            conversation=conversation,
            role="assistant",
            content="".join(full_response).strip() or "当前没有可返回的内容。",
            provider=provider,
            model_name=str(model_info["id"]),
        )
        yield to_sse("done", {"message": MessageRead.model_validate(assistant_message).model_dump(mode="json")})

    return StreamingResponse(event_stream(), media_type="text/event-stream")
