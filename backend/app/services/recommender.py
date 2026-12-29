"""Kural tabanlı ve Gemini destekli kombin önerisi."""
import importlib.util
import logging
import sys
from itertools import product
from pathlib import Path

log = logging.getLogger(__name__)
NEUTRAL = {"siyah", "beyaz", "gri", "lacivert", "bej"}

ROOT_DIR = Path(__file__).resolve().parents[3]
ML_DIR = ROOT_DIR / "ml"
if ML_DIR.exists() and str(ML_DIR) not in sys.path:
    sys.path.insert(0, str(ML_DIR))


def _load_ml_recommend_outfits():
    ml_file = ML_DIR / "recommender.py"
    if not ml_file.exists():
        return None
    spec = importlib.util.spec_from_file_location("ml_recommender", ml_file)
    if spec is None or spec.loader is None:
        return None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return getattr(module, "recommend_outfits", None)


_ml_recommend_outfits = _load_ml_recommend_outfits()


def recommend(items: list[dict], prefs: dict, history: list[dict], context: dict) -> list[dict]:
    temp, rain = context["temperature"], context["precipitation"]
    season = "yaz" if temp >= 22 else "kis" if temp < 10 else "ara"
    pools = {}
    for category in ("ust_giyim", "alt_giyim", "ayakkabi", "dis_giyim"):
        group = [i for i in items if i["category"] == category]
        suitable = [i for i in group if i["season"] in (season, "dort_mevsim")]
        pools[category] = (suitable or group)[:15]

    scores = {}
    for past in history:
        for item_id in past["item_ids"]:
            scores[item_id] = scores.get(item_id, 0) + past["feedback"]

    def score(combo):
        accents = {i["color"] for i in combo} - NEUTRAL
        return (sum(scores.get(i["id"], 0) for i in combo)
                + sum(i["color"] in prefs["color_prefs"] for i in combo)
                - 2 * max(0, len(accents) - 1))

    combos = sorted(product(pools["ust_giyim"], pools["alt_giyim"], pools["ayakkabi"]),
                    key=score, reverse=True)[:3]
    outer = pools["dis_giyim"][:1] if temp < 15 or rain else []
    weather = f"{temp:.0f}°C ve {'yağışlı' if rain else 'yağışsız'}"
    return [{"source": "rule", "item_ids": [i["id"] for i in [*combo, *outer]],
             "reason": f"Hava {weather}; {context['event'].replace('_', ' ')} etkinliği için "
                       "renk uyumuna göre seçildi."}
            for combo in combos]


def recommend_with_gemini(items: list[dict], prefs: dict, history: list[dict], context: dict) -> list[dict]:
    if _ml_recommend_outfits is None:
        return recommend(items, prefs, history, context)

    weather = {
        "temperature": context["temperature"],
        "precipitation": context["precipitation"],
        "condition": context.get("condition") or ("yağışlı" if context["precipitation"] else "açık"),
    }
    ml_result = _ml_recommend_outfits(
        clothes=items,
        weather=weather,
        event=context["event"],
        style_prefs=prefs.get("style_prefs") or [],
        color_prefs=prefs.get("color_prefs") or [],
        history=history,
    )

    if not isinstance(ml_result, dict) or "outfits" not in ml_result:
        return recommend(items, prefs, history, context)

    formatted = []
    for outfit in ml_result["outfits"]:
        item_ids = [
            it["id"] if isinstance(it, dict) else it
            for it in outfit.get("items", [])
        ]
        formatted.append({
            "source": outfit.get("source", "rule"),
            "item_ids": item_ids,
            "reason": outfit.get("reason", ""),
        })
    return formatted


def get_recommender():
    return recommend_with_gemini
