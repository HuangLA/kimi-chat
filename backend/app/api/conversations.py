from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models import User
from app.schemas import ConversationCreate, ConversationRead, ConversationUpdate, MessageRead
from app.services.conversations import conversation_service
from app.services.provider_settings import provider_settings_service

router = APIRouter(prefix="/conversations", tags=["conversations"])


@router.get("", response_model=list[ConversationRead], summary="获取当前用户的对话列表")
def list_conversations(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ConversationRead]:
    conversations = conversation_service.list_conversations(db, current_user.id, limit=limit, offset=offset)
    return [conversation_service.to_read_model(item) for item in conversations]


@router.post("", response_model=ConversationRead, status_code=status.HTTP_201_CREATED, summary="创建新对话")
def create_conversation(
    payload: ConversationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ConversationRead:
    provider = payload.provider
    model_name = payload.model_name
    if provider or model_name:
        try:
            provider, model_info, _ = provider_settings_service.resolve_model_for_user(
                db,
                current_user.id,
                provider,
                model_name,
            )
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
        model_name = str(model_info["id"])

    conversation = conversation_service.create_conversation(
        db=db,
        user_id=current_user.id,
        title=payload.title,
        provider=provider,
        model_name=model_name,
    )
    return conversation_service.to_read_model(conversation)


@router.get("/{conversation_id}", response_model=ConversationRead, summary="获取单个对话")
def get_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ConversationRead:
    conversation = conversation_service.get_owned_conversation(db, conversation_id, current_user.id)
    if not conversation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="对话不存在")
    return conversation_service.to_read_model(conversation)


@router.put("/{conversation_id}", response_model=ConversationRead, summary="重命名对话")
def update_conversation(
    conversation_id: str,
    payload: ConversationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ConversationRead:
    conversation = conversation_service.get_owned_conversation(db, conversation_id, current_user.id)
    if not conversation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="对话不存在")
    updated = conversation_service.update_title(db, conversation, payload.title)
    return conversation_service.to_read_model(updated)


@router.delete("/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT, summary="删除对话")
def delete_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    conversation = conversation_service.get_owned_conversation(db, conversation_id, current_user.id)
    if not conversation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="对话不存在")
    conversation_service.delete_conversation(db, conversation)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.get("/{conversation_id}/messages", response_model=list[MessageRead], summary="获取对话消息")
def get_messages(
    conversation_id: str,
    limit: int = Query(default=100, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[MessageRead]:
    conversation = conversation_service.get_owned_conversation(db, conversation_id, current_user.id)
    if not conversation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="对话不存在")
    messages = conversation_service.list_messages(db, conversation_id, limit=limit, offset=offset)
    return [MessageRead.model_validate(message) for message in messages]
