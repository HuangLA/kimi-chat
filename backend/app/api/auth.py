from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import ensure_unique_username, get_current_user
from app.core.security import create_access_token
from app.db.session import get_db
from app.models import User
from app.schemas import AuthResponse, UserCreate, UserLogin, UserRead
from app.services.auth import auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED, summary="注册新用户")
def register(payload: UserCreate, db: Session = Depends(get_db)) -> AuthResponse:
    ensure_unique_username(db, payload.username)
    user = auth_service.register_user(db, payload.username, payload.password)
    if not user:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="用户名已存在")
    token = create_access_token(user.id)
    return AuthResponse(access_token=token, user=UserRead.model_validate(user))


@router.post("/login", response_model=AuthResponse, summary="用户登录")
def login(payload: UserLogin, db: Session = Depends(get_db)) -> AuthResponse:
    user = auth_service.authenticate_user(db, payload.username, payload.password)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="用户名或密码错误")
    token = create_access_token(user.id)
    return AuthResponse(access_token=token, user=UserRead.model_validate(user))


@router.get("/me", response_model=UserRead, summary="获取当前用户信息")
def me(current_user: User = Depends(get_current_user)) -> UserRead:
    return UserRead.model_validate(current_user)


@router.post("/logout", summary="逻辑登出")
def logout() -> dict[str, bool]:
    return {"success": True}

