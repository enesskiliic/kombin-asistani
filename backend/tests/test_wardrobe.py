from app.db import pool
from app.services.recommender import get_recommender
from app.services.storage import get_storage
from tests.conftest import add_item, png, register

ASK = {"event": "ders", "city": "Eskişehir"}


def test_item_crud_and_isolation(client):
    a, b = register(client), register(client, "b@example.com")
    item = add_item(client, a, "ust_giyim")
    assert len(client.get("/api/clothes?category=ust_giyim", headers=a).json()) == 1
    assert client.get("/api/clothes?category=alt_giyim", headers=a).json() == []
    assert client.get("/api/clothes", headers=b).json() == []
    url = f"/api/clothes/{item['id']}"
    assert client.patch(url, headers=b, json={"color": "siyah"}).status_code == 404
    assert client.delete(url, headers=b).status_code == 404
    assert client.patch(url, headers=a, json={"color": "siyah"}).json()["color"] == "siyah"
    assert client.delete(url, headers=a).status_code == 204


def test_invalid_file(client):
    res = client.post("/api/clothes/predict", headers=register(client),
                      files={"photo": ("a.jpg", b"resim degil", "image/jpeg")})
    assert res.status_code == 415


def test_missing_category(client):
    headers = register(client)
    add_item(client, headers, "ust_giyim")
    res = client.post("/api/outfits/recommend", headers=headers, json=ASK)
    assert res.status_code == 409
    assert res.json()["missing"] == ["alt_giyim", "ayakkabi"]


def test_outfit_and_feedback(client):
    a, b = register(client), register(client, "b@example.com")
    for category in ("ust_giyim", "alt_giyim", "ayakkabi", "dis_giyim"):
        add_item(client, a, category)
    outfit = client.post("/api/outfits/recommend", headers=a, json=ASK).json()["outfits"][0]
    assert len(outfit["items"]) == 4 and outfit["reason"]
    url = f"/api/outfits/{outfit['id']}/feedback"
    assert client.post(url, headers=b, json={"liked": True}).status_code == 404
    assert client.post(url, headers=a, json={"liked": True}).json()["liked"] is True
    summary = client.get("/api/me/data-summary", headers=a).json()
    assert summary["clothes"] == 4 and summary["feedback"] == 1


def test_fallback_when_recommender_fails(client):
    def broken(*args):
        raise TimeoutError

    headers = register(client)
    for category in ("ust_giyim", "alt_giyim", "ayakkabi"):
        add_item(client, headers, category)
    client.app.dependency_overrides[get_recommender] = lambda: broken
    try:
        res = client.post("/api/outfits/recommend", headers=headers, json=ASK)
    finally:
        del client.app.dependency_overrides[get_recommender]
    assert res.status_code == 200 and res.json()["outfits"][0]["source"] == "rule"


def test_delete_account_removes_everything(client):
    headers = register(client)
    item = add_item(client, headers, "ust_giyim")
    path = get_storage().root / item["photo_url"].split("/dev-files/")[1]
    assert path.exists()
    wrong = client.request("DELETE", "/api/me", headers=headers, json={"password": "x"})
    assert wrong.status_code == 403
    ok = client.request("DELETE", "/api/me", headers=headers, json={"password": "parola123"})
    assert ok.status_code == 204 and not path.exists()
    with pool.connection() as conn:
        for table in ("users", "sessions", "items", "uploads", "outfits"):
            assert conn.execute(f"SELECT count(*) AS n FROM {table}").fetchone()["n"] == 0


def test_delete_data_keeps_account(client):
    headers = register(client)
    add_item(client, headers, "ust_giyim")
    assert client.delete("/api/me/data", headers=headers).json()["clothes"] == 0
    assert client.get("/api/clothes", headers=headers).json() == []
    assert client.patch("/api/me", headers=headers, json={"name": "Yeni"}).json()["name"] == "Yeni"


def test_predict_returns_flat_prediction(client):
    """Tahmin, sözleşmedeki gibi düz predicted ve confidence alanlarıyla döner."""
    res = client.post("/api/clothes/predict", headers=register(client),
                      files={"photo": ("a.png", png(), "image/png")})
    assert res.status_code == 200, res.text
    body = res.json()
    predicted = body["predicted"]
    assert "predicted" not in predicted
    assert predicted["category"] in ("ust_giyim", "alt_giyim", "ayakkabi", "dis_giyim")
    assert predicted["color"] and predicted["pattern"] and predicted["season"]
    assert 0 <= body["confidence"]["category"] <= 1


def test_disliked_items_are_ranked_lower(client):
    """Beğenilmeyen kombindeki üst giyim sonraki önerilerde geriye düşer (İG-12)."""
    headers = register(client)
    first_top = add_item(client, headers, "ust_giyim")
    second_top = add_item(client, headers, "ust_giyim")
    add_item(client, headers, "alt_giyim")
    add_item(client, headers, "ayakkabi")
    add_item(client, headers, "dis_giyim")
    outfits = client.post("/api/outfits/recommend", headers=headers, json=ASK).json()["outfits"]
    top_of = lambda o: next(i["id"] for i in o["items"] if i["category"] == "ust_giyim")
    disliked = top_of(outfits[0])
    for outfit in outfits:
        if top_of(outfit) == disliked:
            client.post(f"/api/outfits/{outfit['id']}/feedback", headers=headers, json={"liked": False})
    again = client.post("/api/outfits/recommend", headers=headers, json=ASK).json()["outfits"]
    assert top_of(again[0]) != disliked
    assert {first_top["id"], second_top["id"]} >= {disliked}
