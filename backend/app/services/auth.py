from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_password, verify_password
from app.models import User


class AuthService:
    def get_user_by_username(self, db: Session, username: str) -> User | None:
        return db.scalar(select(User).where(User.username == username))

    def register_user(self, db: Session, username: str, password: str) -> User | None:
        if self.get_user_by_username(db, username):
            return None

        user = User(username=username, password_hash=hash_password(password))
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    def authenticate_user(self, db: Session, username: str, password: str) -> User | None:
        user = self.get_user_by_username(db, username)
        if not user or not verify_password(password, user.password_hash):
            return None
        return user


auth_service = AuthService()

