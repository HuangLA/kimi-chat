def test_models_route_only_returns_configured_providers(client, auth_headers):
    initial_models_response = client.get("/models", headers=auth_headers)
    assert initial_models_response.status_code == 200
    assert initial_models_response.json() == []

    save_response = client.put(
        "/settings/providers/kimi/modes/moonshot_api_key",
        json={"api_key": "sk-moonshot-test"},
        headers=auth_headers,
    )
    assert save_response.status_code == 200

    models_response = client.get("/models", headers=auth_headers)
    assert models_response.status_code == 200
    groups = models_response.json()
    assert [group["provider"] for group in groups] == ["kimi"]
    assert [model["id"] for model in groups[0]["models"]] == ["kimi-k2.5", "kimi-k2", "kimi-k2-thinking"]

    client.delete("/settings/providers/kimi/modes/moonshot_api_key", headers=auth_headers)
    after_delete_response = client.get("/models", headers=auth_headers)
    assert after_delete_response.status_code == 200
    assert after_delete_response.json() == []


def test_provider_settings_masks_saved_secret_and_exposes_available_models(client, auth_headers):
    save_response = client.put(
        "/settings/providers/kimi/modes/moonshot_api_key",
        json={"api_key": "sk-moonshot-test-123456"},
        headers=auth_headers,
    )
    assert save_response.status_code == 200

    settings_response = client.get("/settings/providers", headers=auth_headers)
    assert settings_response.status_code == 200
    groups = settings_response.json()
    kimi_group = next(group for group in groups if group["provider"] == "kimi")
    api_mode = next(mode for mode in kimi_group["auth_modes"] if mode["mode"] == "moonshot_api_key")

    assert api_mode["connected"] is True
    assert api_mode["available"] is True
    assert api_mode["configured_by_user"] is True
    assert api_mode["masked_secret"].startswith("sk-moo")
    assert api_mode["masked_secret"].endswith("3456")
    assert [model["available"] for model in kimi_group["models"]] == [True, True, True, False]


def test_create_conversation_rejects_unavailable_provider_selection(client, auth_headers):
    response = client.post(
        "/conversations",
        json={"provider": "kimi", "model_name": "kimi-k2.5"},
        headers=auth_headers,
    )
    assert response.status_code == 400
    assert "请先在设置里完成连接" in response.json()["detail"]


def test_provider_settings_rejects_kimi_code_key_for_open_platform_mode(client, auth_headers):
    response = client.put(
        "/settings/providers/kimi/modes/moonshot_api_key",
        json={"api_key": "sk-kimi-test-123456"},
        headers=auth_headers,
    )
    assert response.status_code == 400
    assert "Kimi Code Key" in response.json()["detail"]


def test_provider_settings_rejects_non_kimi_code_key_for_cli_mode(client, auth_headers):
    response = client.put(
        "/settings/providers/kimi/modes/kimi_code_cli",
        json={"api_key": "sk-platform-test-123456"},
        headers=auth_headers,
    )
    assert response.status_code == 400
    assert "sk-kimi-" in response.json()["detail"]


def test_user_can_opt_in_to_server_cli_key_and_unlock_kimi_for_coding(client, auth_headers):
    from app.core.config import settings
    from app.services.kimi_cli import kimi_cli_service

    original_enable_real_llm = settings.enable_real_llm
    original_mock_llm = settings.mock_llm
    original_kimi_code_api_key = settings.kimi_code_api_key
    original_kimi_cli_auto_approve = settings.kimi_cli_auto_approve
    original_resolve_command = kimi_cli_service.resolve_command

    settings.enable_real_llm = True
    settings.mock_llm = False
    settings.kimi_code_api_key = "sk-kimi-server-test"
    settings.kimi_cli_auto_approve = True
    kimi_cli_service.resolve_command = lambda: "/usr/local/bin/kimi"

    try:
        initial_models_response = client.get("/models", headers=auth_headers)
        assert initial_models_response.status_code == 200
        assert initial_models_response.json() == []

        settings_response = client.get("/settings/providers", headers=auth_headers)
        kimi_group = next(group for group in settings_response.json() if group["provider"] == "kimi")
        cli_mode = next(mode for mode in kimi_group["auth_modes"] if mode["mode"] == "kimi_code_cli")
        assert cli_mode["connected"] is True
        assert cli_mode["configured_by_user"] is False

        enable_response = client.put(
            "/settings/providers/kimi/modes/kimi_code_cli",
            json={"use_server_fallback": True},
            headers=auth_headers,
        )
        assert enable_response.status_code == 200

        models_response = client.get("/models", headers=auth_headers)
        groups = models_response.json()
        assert [group["provider"] for group in groups] == ["kimi"]
        assert [model["id"] for model in groups[0]["models"]] == ["kimi-for-coding"]
    finally:
        settings.enable_real_llm = original_enable_real_llm
        settings.mock_llm = original_mock_llm
        settings.kimi_code_api_key = original_kimi_code_api_key
        settings.kimi_cli_auto_approve = original_kimi_cli_auto_approve
        kimi_cli_service.resolve_command = original_resolve_command
