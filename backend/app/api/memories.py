from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models import User
from app.schemas import MemoryCreate, MemoryRead
from app.services.memory import memory_service

router = APIRouter(prefix="/memories", tags=["memories"])


@router.get("", response_model=list[MemoryRead], summary="获取用户记忆列表")
def list_memories(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[MemoryRead]:
    memories = memory_service.list_memories(db, current_user.id)
    return [MemoryRead.model_validate(memory) for memory in memories]


@router.post("", response_model=MemoryRead, status_code=status.HTTP_201_CREATED, summary="添加记忆")
def create_memory(
    payload: MemoryCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> MemoryRead:
    memory = memory_service.create_memory(
        db=db,
        user_id=current_user.id,
        content=payload.content,
        category=payload.category,
        extracted_from="manual",
    )
    return MemoryRead.model_validate(memory)


@router.delete("/{memory_id}", status_code=status.HTTP_204_NO_CONTENT, summary="删除记忆")
def delete_memory(
    memory_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    deleted = memory_service.delete_memory(db, current_user.id, memory_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="记忆不存在")
    return Response(status_code=status.HTTP_204_NO_CONTENT)

