def test_manual_memory_crud(client, auth_headers):
    create_response = client.post(
        "/memories",
        json={"content": "用户偏好简洁回答", "category": "manual"},
        headers=auth_headers,
    )
    assert create_response.status_code == 201
    memory_id = create_response.json()["id"]

    list_response = client.get("/memories", headers=auth_headers)
    assert list_response.status_code == 200
    assert len(list_response.json()) == 1

    delete_response = client.delete(f"/memories/{memory_id}", headers=auth_headers)
    assert delete_response.status_code == 204

    list_after_delete = client.get("/memories", headers=auth_headers)
    assert list_after_delete.json() == []

