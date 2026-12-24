import uuid
from itertools import product
from vocab import REQUIRED_CATEGORIES
from gemini_client import generate_reasons

NEUTRAL_COLORS = {"siyah", "beyaz", "gri", "lacivert", "bej", "kahverengi"}


def _target_seasons(temp: float) -> set[str]:
    if temp <= 12:
        return {"kis", "ara", "dort_mevsim"}
    if temp >= 24:
        return {"yaz", "ara", "dort_mevsim"}
    return {"ara", "dort_mevsim", "yaz", "kis"}


def _score_combo(items: list[dict], weather: dict, event: str, style_prefs: list[str], color_prefs: list[str]) -> float:
    score = 0.0
    temp = weather.get("temperature", 18)
    valid_seasons = _target_seasons(temp)

    for item in items:
        if item["season"] in valid_seasons:
            score += 2.0
        if item["color"] in color_prefs:
            score += 1.5
        if item["color"] in NEUTRAL_COLORS:
            score += 0.8

    patterned = sum(1 for i in items if i["pattern"] != "duz")
    if patterned <= 1:
        score += 1.5
    else:
        score -= 1.0

    has_outer = any(i["category"] == "dis_giyim" for i in items)
    if (temp <= 14 or weather.get("precipitation")) and has_outer:
        score += 2.5

    return score


def _rule_reason(items: list[dict], weather: dict, event: str) -> str:
    temp = weather.get("temperature", 18)
    cond = weather.get("condition", "açık")
    colors = ", ".join(dict.fromkeys(i["color"] for i in items))
    return (
        f"{temp}°C ve {cond} hava ile '{event}' etkinliğine uygun olarak "
        f"{colors} tonlarında dengeli bir kombin seçildi."
    )


def recommend_outfits(
    clothes: list[dict],
    weather: dict,
    event: str,
    style_prefs: list[str] | None = None,
    color_prefs: list[str] | None = None,
    limit: int = 3,
) -> dict:
    style_prefs = style_prefs or []
    color_prefs = color_prefs or []

    by_cat = {"ust_giyim": [], "alt_giyim": [], "ayakkabi": [], "dis_giyim": []}
    for c in clothes:
        if c["category"] in by_cat:
            by_cat[c["category"]].append(c)

    missing = [cat for cat in REQUIRED_CATEGORIES if not by_cat[cat]]
    if missing:
        return {
            "error": "missing_category",
            "missing": missing,
            "message": f"Kombin oluşturmak için eksik kategori: {', '.join(missing)}",
        }

    needs_outer = weather.get("temperature", 18) <= 14 or weather.get("precipitation", False)
    outer_pool = by_cat["dis_giyim"] if (needs_outer and by_cat["dis_giyim"]) else [None]

    combos = []
    for top, bottom, shoe, outer in product(by_cat["ust_giyim"], by_cat["alt_giyim"], by_cat["ayakkabi"], outer_pool):
        items = [top, bottom, shoe] + ([outer] if outer else [])
        score = _score_combo(items, weather, event, style_prefs, color_prefs)
        combos.append((score, items))

    combos.sort(key=lambda x: x[0], reverse=True)
    top_combos = [items for _, items in combos[:limit]]

    gemini_reasons = generate_reasons(weather, event, style_prefs, color_prefs, top_combos)
    source = "gemini" if gemini_reasons else "rule"

    outfits = []
    for idx, items in enumerate(top_combos):
        reason = gemini_reasons[idx] if gemini_reasons else _rule_reason(items, weather, event)
        outfits.append({
            "id": f"outfit_{uuid.uuid4().hex[:8]}",
            "items": items,
            "reason": reason,
            "source": source,
            "liked": None,
        })

    return {
        "weather": weather,
        "event": event,
        "outfits": outfits,
    }
