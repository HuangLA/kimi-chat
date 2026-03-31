from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models import User
from app.schemas import ProviderModeUpdate, ProviderSettingRead
from app.services.provider_settings import provider_settings_service

router = APIRouter(prefix="/settings", tags=["settings"])


@router.get("/providers", response_model=list[ProviderSettingRead], summary="获取 provider 设置")
def list_provider_settings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ProviderSettingRead]:
    groups = provider_settings_service.list_provider_settings(db, current_user.id)
    return [ProviderSettingRead.model_validate(item) for item in groups]


@router.put(
    "/providers/{provider}/modes/{auth_mode}",
    response_model=ProviderSettingRead,
    summary="保存单个 provider 接入方式",
)
def upsert_provider_mode(
    provider: str,
    auth_mode: str,
    payload: ProviderModeUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ProviderSettingRead:
    try:
        group = provider_settings_service.upsert_provider_mode(
            db,
            user_id=current_user.id,
            provider=provider,
            auth_mode=auth_mode,
            api_key=payload.api_key,
            use_server_fallback=payload.use_server_fallback,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return ProviderSettingRead.model_validate(group)


@router.delete(
    "/providers/{provider}/modes/{auth_mode}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="移除单个 provider 接入方式",
)
def delete_provider_mode(
    provider: str,
    auth_mode: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    try:
        provider_settings_service.delete_provider_mode(
            db,
            user_id=current_user.id,
            provider=provider,
            auth_mode=auth_mode,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return Response(status_code=status.HTTP_204_NO_CONTENT)
