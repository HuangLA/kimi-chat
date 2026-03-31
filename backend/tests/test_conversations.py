def test_conversation_crud_flow(client, auth_headers):
    create_response = client.post(
        "/conversations",
        json={"title": "我的计划"},
        headers=auth_headers,
    )
    assert create_response.status_code == 201
    conversation_id = create_response.json()["id"]

    list_response = client.get("/conversations", headers=auth_headers)
    assert list_response.status_code == 200
    assert len(list_response.json()) == 1

    update_response = client.put(
        f"/conversations/{conversation_id}",
        json={"title": "已更新的标题"},
        headers=auth_headers,
    )
    assert update_response.status_code == 200
    assert update_response.json()["title"] == "已更新的标题"

    delete_response = client.delete(f"/conversations/{conversation_id}", headers=auth_headers)
    assert delete_response.status_code == 204

    detail_response = client.get(f"/conversations/{conversation_id}", headers=auth_headers)
    assert detail_response.status_code == 404


def test_user_cannot_read_other_users_conversation(client, auth_headers):
    create_response = client.post("/conversations", json={"title": "Alice"}, headers=auth_headers)
    conversation_id = create_response.json()["id"]

    client.post("/auth/register", json={"username": "bob", "password": "password123"})
    login_response = client.post("/auth/login", json={"username": "bob", "password": "password123"})
    bob_headers = {"Authorization": f"Bearer {login_response.json()['access_token']}"}

    response = client.get(f"/conversations/{conversation_id}", headers=bob_headers)
    assert response.status_code == 404

