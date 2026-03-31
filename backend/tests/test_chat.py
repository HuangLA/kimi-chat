def enable_mock_kimi_provider(client, auth_headers):
    response = client.put(
        "/settings/providers/kimi/modes/kimi_code_cli",
        json={"api_key": "sk-kimi-test"},
        headers=auth_headers,
    )
    assert response.status_code == 200


def test_chat_stream_saves_messages_and_extracts_memory(client, auth_headers):
    enable_mock_kimi_provider(client, auth_headers)
    conversation_response = client.post(
        "/conversations",
        json={"title": "聊天"},
        headers=auth_headers,
    )
    conversation_id = conversation_response.json()["id"]

    with client.stream(
        "POST",
        "/chat/stream",
        json={
            "conversation_id": conversation_id,
            "content": "我喜欢Python，请推荐一门语言。",
            "provider": "kimi",
            "model_name": "kimi-for-coding",
        },
        headers=auth_headers,
    ) as response:
        body = "".join(chunk.decode() if isinstance(chunk, bytes) else chunk for chunk in response.iter_text())

    assert response.status_code == 200
    assert "event: done" in body

    messages_response = client.get(f"/conversations/{conversation_id}/messages", headers=auth_headers)
    assert messages_response.status_code == 200
    messages = messages_response.json()
    assert len(messages) == 2
    assert messages[0]["role"] == "user"
    assert messages[1]["role"] == "assistant"

    memories_response = client.get("/memories", headers=auth_headers)
    assert memories_response.status_code == 200
    assert any("用户喜欢Python" in item["content"] for item in memories_response.json())


def test_default_title_stays_until_first_user_message_and_preserves_custom_titles(client, auth_headers):
    enable_mock_kimi_provider(client, auth_headers)
    create_default_response = client.post("/conversations", json={}, headers=auth_headers)
    assert create_default_response.status_code == 201
    default_conversation_id = create_default_response.json()["id"]
    assert create_default_response.json()["title"] == "新对话"

    with client.stream(
        "POST",
        "/chat/stream",
        json={
            "conversation_id": default_conversation_id,
            "content": "请帮我整理一份东京五日游攻略，重点放在交通和住宿。",
            "provider": "kimi",
            "model_name": "kimi-for-coding",
        },
        headers=auth_headers,
    ) as response:
        _ = "".join(chunk.decode() if isinstance(chunk, bytes) else chunk for chunk in response.iter_text())

    detail_response = client.get(f"/conversations/{default_conversation_id}", headers=auth_headers)
    assert detail_response.status_code == 200
    assert detail_response.json()["title"] != "新对话"
    assert "东京五日游攻略" in detail_response.json()["title"]

    custom_response = client.post("/conversations", json={"title": "旅行计划"}, headers=auth_headers)
    custom_conversation_id = custom_response.json()["id"]
    with client.stream(
        "POST",
        "/chat/stream",
        json={
            "conversation_id": custom_conversation_id,
            "content": "请继续帮我补充大阪的景点安排。",
            "provider": "kimi",
            "model_name": "kimi-for-coding",
        },
        headers=auth_headers,
    ) as response:
        _ = "".join(chunk.decode() if isinstance(chunk, bytes) else chunk for chunk in response.iter_text())

    custom_detail = client.get(f"/conversations/{custom_conversation_id}", headers=auth_headers)
    assert custom_detail.status_code == 200
    assert custom_detail.json()["title"] == "旅行计划"


def test_chat_and_memory_are_isolated_between_accounts(client, auth_headers):
    enable_mock_kimi_provider(client, auth_headers)
    conversation_response = client.post(
        "/conversations",
        json={"title": "Alice 的聊天"},
        headers=auth_headers,
    )
    conversation_id = conversation_response.json()["id"]

    with client.stream(
        "POST",
        "/chat/stream",
        json={
            "conversation_id": conversation_id,
            "content": "我喜欢测试驱动开发。",
            "provider": "kimi",
            "model_name": "kimi-for-coding",
        },
        headers=auth_headers,
    ) as response:
        body = "".join(chunk.decode() if isinstance(chunk, bytes) else chunk for chunk in response.iter_text())

    assert response.status_code == 200
    assert "event: done" in body

    client.post("/auth/register", json={"username": "bob", "password": "password123"})
    login_response = client.post("/auth/login", json={"username": "bob", "password": "password123"})
    bob_headers = {"Authorization": f"Bearer {login_response.json()['access_token']}"}

    bob_chat_response = client.post(
        "/chat/stream",
        json={
            "conversation_id": conversation_id,
            "content": "帮我接着这个对话继续。",
            "provider": "kimi",
            "model_name": "kimi-for-coding",
        },
        headers=bob_headers,
    )
    assert bob_chat_response.status_code == 404

    bob_conversations_response = client.get("/conversations", headers=bob_headers)
    assert bob_conversations_response.status_code == 200
    assert bob_conversations_response.json() == []

    bob_memories_response = client.get("/memories", headers=bob_headers)
    assert bob_memories_response.status_code == 200
    assert bob_memories_response.json() == []
