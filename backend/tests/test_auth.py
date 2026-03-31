def test_register_login_and_me(client):
    register_response = client.post(
        "/auth/register",
        json={"username": "tester", "password": "testpass123"},
    )
    assert register_response.status_code == 201
    payload = register_response.json()
    assert payload["user"]["username"] == "tester"
    assert payload["access_token"]

    login_response = client.post(
        "/auth/login",
        json={"username": "tester", "password": "testpass123"},
    )
    assert login_response.status_code == 200
    token = login_response.json()["access_token"]

    me_response = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_response.status_code == 200
    assert me_response.json()["username"] == "tester"


def test_duplicate_username_rejected(client):
    payload = {"username": "tester", "password": "testpass123"}
    assert client.post("/auth/register", json=payload).status_code == 201
    assert client.post("/auth/register", json=payload).status_code == 409

