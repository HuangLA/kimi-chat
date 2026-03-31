from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models import User
from app.schemas import ProviderGroup
from app.services.provider_settings import provider_settings_service

router = APIRouter(prefix="/models", tags=["models"])


@router.get("", response_model=list[ProviderGroup], summary="获取模型目录")
def list_models(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ProviderGroup]:
    groups = provider_settings_service.list_available_model_groups(db, current_user.id)
    return [ProviderGroup.model_validate(item) for item in groups]
