import json
import os
from google import genai


def build_prompt(weather: dict, event: str, style_prefs: list[str], color_prefs: list[str], candidates: list[dict]) -> str:
    return f"""Sen "Kombin Asistanı" yapay zeka moda danışmanısın.
Aşağıdaki hava durumu, etkinlik, kullanıcı tercihleri ve gardıroptan seçilmiş aday kombinlere göre
her kombin için kısa, ikna edici, Türkçe bir gerekçe (reason) yaz.

Hava durumu: {json.dumps(weather, ensure_ascii=False)}
Etkinlik: {event}
Kullanıcı stil tercihleri: {style_prefs}
Kullanıcı renk tercihleri: {color_prefs}

Aday kombinler (JSON):
{json.dumps(candidates, ensure_ascii=False)}

Sadece şu JSON formatında yanıt ver, başka açıklama ekleme:
{{
  "reasons": [
    {{ "index": 0, "reason": "..." }}
  ]
}}
"""


# gemini-2.5-flash yeni kullanıcılara kapatıldı; model .env'deki GEMINI_MODEL ile değiştirilebilir.
DEFAULT_MODEL = "gemini-3.5-flash-lite"


def generate_reasons(weather: dict, event: str, style_prefs: list[str], color_prefs: list[str], candidates: list[dict]) -> list[str] | None:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return None
    try:
        client = genai.Client(api_key=api_key)
        prompt = build_prompt(weather, event, style_prefs, color_prefs, candidates)
        resp = client.models.generate_content(model=os.getenv("GEMINI_MODEL", DEFAULT_MODEL), contents=prompt)
        raw = resp.text.strip().removeprefix("```json").removesuffix("```").strip()
        data = json.loads(raw)
        reasons = [item["reason"] for item in sorted(data["reasons"], key=lambda x: x["index"])]
        if len(reasons) == len(candidates):
            return reasons
        return None
    except Exception:
        return None
