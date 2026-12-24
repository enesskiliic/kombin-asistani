"""Kural tabanlı kombin önerisi."""
from itertools import product

NEUTRAL = {"siyah", "beyaz", "gri", "lacivert", "bej"}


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


def get_recommender():
    return recommend
