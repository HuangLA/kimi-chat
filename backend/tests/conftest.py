from __future__ import annotations

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import settings
from app.db.session import get_db
from app.main import app
from app.models import Base

engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
    future=True,
)
TestingSessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False, future=True)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def reset_database():
    original_mock_llm = settings.mock_llm
    original_enable_real_llm = settings.enable_real_llm
    original_moonshot_api_key = settings.moonshot_api_key
    original_kimi_code_api_key = settings.kimi_code_api_key
    settings.mock_llm = True
    settings.enable_real_llm = False
    settings.moonshot_api_key = ""
    settings.kimi_code_api_key = ""
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)
    settings.mock_llm = original_mock_llm
    settings.enable_real_llm = original_enable_real_llm
    settings.moonshot_api_key = original_moonshot_api_key
    settings.kimi_code_api_key = original_kimi_code_api_key


@pytest.fixture
def client() -> TestClient:
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def auth_headers(client: TestClient) -> dict[str, str]:
    client.post(
        "/auth/register",
        json={"username": "alice", "password": "password123"},
    )
    login_response = client.post(
        "/auth/login",
        json={"username": "alice", "password": "password123"},
    )
    token = login_response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
