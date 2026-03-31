def test_chat_stream_preserves_user_message_when_generation_is_cancelled(client, auth_headers):
    from app.services.llm import llm_service

    enable_response = client.put(
        "/settings/providers/kimi/modes/kimi_code_cli",
        json={"api_key": "sk-kimi-test"},
        headers=auth_headers,
    )
    assert enable_response.status_code == 200

    async def cancel_stream(*args, **kwargs):
        yield "部分回复"
        raise RuntimeError("客户端已断开")

    original_stream_reply = llm_service.stream_reply
    llm_service.stream_reply = cancel_stream

    try:
        conversation_response = client.post(
            "/conversations",
            json={"title": "取消测试"},
            headers=auth_headers,
        )
        conversation_id = conversation_response.json()["id"]

        with client.stream(
            "POST",
            "/chat/stream",
            json={
                "conversation_id": conversation_id,
                "content": "请开始回复，然后中断。",
                "provider": "kimi",
                "model_name": "kimi-for-coding",
            },
            headers=auth_headers,
        ) as response:
            body = "".join(chunk.decode() if isinstance(chunk, bytes) else chunk for chunk in response.iter_text())

        assert response.status_code == 200
        assert "event: error" in body

        messages_response = client.get(f"/conversations/{conversation_id}/messages", headers=auth_headers)
        messages = messages_response.json()
        assert len(messages) == 1
        assert messages[0]["role"] == "user"
    finally:
        llm_service.stream_reply = original_stream_reply
