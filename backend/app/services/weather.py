"""Open-Meteo hava durumu servisi."""
import time

import httpx

_cache: dict[str, tuple[float, dict]] = {}
TTL = 600


class CityNotFound(Exception):
    pass


class WeatherUnavailable(Exception):
    pass


def describe(code: int) -> str:
    """WMO hava kodu -> Türkçe."""
    if code == 0:
        return "açık"
    if code <= 2:
        return "parçalı bulutlu"
    if code == 3:
        return "bulutlu"
    if code <= 48:
        return "sisli"
    if 71 <= code <= 77 or code in (85, 86):
        return "karlı"
    if code >= 95:
        return "fırtınalı"
    return "yağmurlu"


def fetch_weather(city: str) -> dict:
    key = city.strip().lower()
    hit = _cache.get(key)
    if hit and time.time() - hit[0] < TTL:
        return hit[1]
    try:
        with httpx.Client(timeout=8) as client:
            geo = client.get("https://geocoding-api.open-meteo.com/v1/search",
                             params={"name": city.strip(), "count": 1, "language": "tr"})
            geo.raise_for_status()
            results = geo.json().get("results")
            if not results:
                raise CityNotFound(city)
            place = results[0]
            res = client.get("https://api.open-meteo.com/v1/forecast", params={
                "latitude": place["latitude"], "longitude": place["longitude"],
                "current": "temperature_2m,precipitation,weather_code"})
            res.raise_for_status()
            current = res.json()["current"]
        data = {"city": place["name"], "temperature": round(current["temperature_2m"]),
                "precipitation": current["precipitation"] > 0,
                "condition": describe(current["weather_code"])}
    except (httpx.HTTPError, KeyError, ValueError) as exc:
        raise WeatherUnavailable() from exc
    _cache[key] = (time.time(), data)
    return data


def get_weather_provider():
    return fetch_weather
