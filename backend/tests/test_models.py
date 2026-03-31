from app.models import Conversation, Memory, Message, ModelConfig, ProviderCredential, User


def test_model_catalog_requires_auth(client, auth_headers):
    unauthorized = client.get("/models")
    assert unauthorized.status_code == 401

    authorized = client.get("/models", headers=auth_headers)
    assert authorized.status_code == 200
    assert authorized.json() == []


def test_sqlalchemy_models_registered():
    assert User.__tablename__ == "users"
    assert Conversation.__tablename__ == "conversations"
    assert Message.__tablename__ == "messages"
    assert Memory.__tablename__ == "memories"
    assert ModelConfig.__tablename__ == "model_configs"
    assert ProviderCredential.__tablename__ == "provider_credentials"


def test_provider_settings_service_starts_with_no_available_models(client, auth_headers):
    response = client.get("/settings/providers", headers=auth_headers)
    assert response.status_code == 200
    payload = response.json()
    assert len(payload) == 1
    assert payload[0]["provider"] == "kimi"
    assert all(group["configured"] is False for group in payload)
