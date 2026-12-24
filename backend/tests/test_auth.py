from app.db import pool
from tests.conftest import register


def test_register_requires_kvkk(client):
    res = client.post("/api/auth/register", json={
        "name": "x", "email": "x@example.com", "password": "parola123",
        "kvkk_consent": False})
    assert res.status_code == 400


def test_password_is_hashed_and_email_unique(client):
    register(client)
    with pool.connection() as conn:
        row = conn.execute("SELECT password_hash FROM users").fetchone()
    assert row["password_hash"].startswith("$2")
    res = client.post("/api/auth/register", json={
        "name": "y", "email": "A@example.com", "password": "parola123",
        "kvkk_consent": True})
    assert res.status_code == 409


def test_login_logout(client):
    register(client)
    token = client.post("/api/auth/login", json={
        "email": "a@example.com", "password": "parola123"}).json()["token"]
    headers = {"Authorization": f"Bearer {token}"}
    assert client.get("/api/me", headers=headers).status_code == 200
    assert client.post("/api/auth/logout", headers=headers).status_code == 204
    assert client.get("/api/me", headers=headers).status_code == 401


def test_brute_force_lock(client):
    register(client)
    bad = {"email": "a@example.com", "password": "yanlisparola"}
    for _ in range(5):
        assert client.post("/api/auth/login", json=bad).status_code == 401
    good = {"email": "a@example.com", "password": "parola123"}
    assert client.post("/api/auth/login", json=good).status_code == 429
