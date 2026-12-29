import logging

from fastapi import APIRouter, Depends, HTTPException

from ..db import get_db
from ..schemas import Feedback, RecommendRequest
from ..security import current_user
from ..services import recommender
from ..services.storage import get_storage
from ..services.weather import CityNotFound, WeatherUnavailable, get_weather_provider
from .wardrobe import to_item

router = APIRouter(prefix="/api", tags=["kombin"])
REQUIRED = ("ust_giyim", "alt_giyim", "ayakkabi")
log = logging.getLogger(__name__)


def weather_or_error(provider, city):
    try:
        return provider(city)
    except CityNotFound:
        raise HTTPException(404, "Şehir bulunamadı")
    except WeatherUnavailable:
        raise HTTPException(503, "Hava durumu servisine ulaşılamadı")


@router.get("/weather")
def weather(city: str, user=Depends(current_user), provider=Depends(get_weather_provider)):
    return weather_or_error(provider, city)


@router.post("/outfits/recommend")
def recommend_outfits(body: RecommendRequest, user=Depends(current_user), db=Depends(get_db),
                      storage=Depends(get_storage), provider=Depends(get_weather_provider),
                      recommend=Depends(recommender.get_recommender)):
    items = db.execute("SELECT * FROM items WHERE user_id = %s ORDER BY id DESC",
                       (user["id"],)).fetchall()
    missing = [c for c in REQUIRED if c not in {i["category"] for i in items}]
    if missing:
        raise HTTPException(409, {"error": "missing_category", "missing": missing,
                                  "message": "Gardırobunuzda eksik kategori var."})
    weather = weather_or_error(provider, body.city)
    history = db.execute(
        "SELECT o.feedback, array_agg(oi.item_id) AS item_ids FROM outfits o "
        "JOIN outfit_items oi ON oi.outfit_id = o.id "
        "WHERE o.user_id = %s AND o.feedback IS NOT NULL GROUP BY o.id "
        "ORDER BY o.created_at DESC LIMIT 50", (user["id"],)).fetchall()
    fields = ("id", "category", "color", "pattern", "season")
    args = ([{k: i[k] for k in fields} for i in items],
            {"style_prefs": user["style_prefs"], "color_prefs": user["color_prefs"]},
            history,
            {"event": body.event.value, "temperature": weather["temperature"],
             "precipitation": weather["precipitation"],
             "condition": weather.get("condition")})
    owned = {i["id"]: i for i in items}

    def valid(results):
        return [r for r in results
                if r.get("item_ids") and set(r["item_ids"]) <= owned.keys() and r.get("reason")]

    try:
        results = valid(recommend(*args))
    except Exception:
        log.exception("Öneri servisi hata verdi, kural tabanlı yedek kullanılıyor")
        results = []
    results = results or valid(recommender.recommend(*args))

    outfits = []
    with db.transaction():
        for result in results:
            source = "gemini" if result.get("source") == "gemini" else "rule"
            outfit_id = db.execute(
                "INSERT INTO outfits (user_id, event, city, temperature, precipitation, "
                "reason, source) VALUES (%s, %s, %s, %s, %s, %s, %s) RETURNING id",
                (user["id"], body.event.value, weather["city"], weather["temperature"],
                 weather["precipitation"], result["reason"], source)).fetchone()["id"]
            item_ids = list(dict.fromkeys(result["item_ids"]))
            for item_id in item_ids:
                db.execute("INSERT INTO outfit_items VALUES (%s, %s)", (outfit_id, item_id))
            outfits.append({"id": str(outfit_id), "reason": result["reason"], "source": source,
                            "liked": None,
                            "items": [to_item(owned[i], storage) for i in item_ids]})
    return {"weather": weather, "event": body.event.value, "outfits": outfits}


@router.post("/outfits/{outfit_id}/feedback")
def feedback(outfit_id: int, body: Feedback, user=Depends(current_user), db=Depends(get_db)):
    row = db.execute("UPDATE outfits SET feedback = %s WHERE id = %s AND user_id = %s "
                     "RETURNING id", (1 if body.liked else -1, outfit_id, user["id"])).fetchone()
    if not row:
        raise HTTPException(404, "Kombin bulunamadı")
    return {"id": str(outfit_id), "liked": body.liked}
