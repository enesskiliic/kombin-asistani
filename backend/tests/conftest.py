import io
import os
import tempfile

os.environ["DATABASE_URL"] = os.getenv(
    "TEST_DATABASE_URL", "postgresql://moda:moda@localhost:5432/moda_test")
os.environ["STORAGE"] = "local"
os.environ["LOCAL_UPLOAD_DIR"] = tempfile.mkdtemp()

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.db import pool
from app.main import app
from app.services.weather import get_weather_provider


@pytest.fixture(scope="session")
def client():
    app.dependency_overrides[get_weather_provider] = lambda: (
        lambda city: {"city": city, "temperature": 8, "precipitation": True,
                      "condition": "yağmurlu"})
    with TestClient(app) as c:
        yield c


@pytest.fixture(autouse=True)
def clean(client):
    with pool.connection() as conn:
        conn.execute("TRUNCATE users RESTART IDENTITY CASCADE")


def register(client, email="a@example.com"):
    res = client.post("/api/auth/register", json={
        "name": "test", "email": email, "password": "parola123", "kvkk_consent": True})
    assert res.status_code == 200, res.text
    return {"Authorization": f"Bearer {res.json()['token']}"}


def png():
    out = io.BytesIO()
    Image.new("RGB", (50, 50), "blue").save(out, "PNG")
    return out.getvalue()


def add_item(client, headers, category):
    up = client.post("/api/clothes/predict", headers=headers,
                     files={"photo": ("a.png", png(), "image/png")}).json()
    res = client.post("/api/clothes", headers=headers, json={
        "photo_key": up["photo_key"], "category": category,
        "color": "mavi", "pattern": "duz"})
    assert res.status_code == 200, res.text
    return res.json()
