# Ön yüz ↔ REST API sözleşmesi (taslak)

Ön yüzün beklediği uç noktalar. Backend ekibiyle birlikte netleştirilecek; değişiklik
olursa yalnızca `src/api/realApi.js` ve bu dosya güncellenir. Sahte API
(`src/api/mock/mockApi.js`) aynı yanıt biçimlerini döndürür.

- Taban adres: `VITE_API_URL` (ör. `http://localhost:8000/api`)
- Biçim: JSON; fotoğraf yükleme `multipart/form-data` (SA-01)
- Oturum: her istekte `Authorization: Bearer <token>` (GG-03). Geçersiz oturum → `401`
- Etiket değerleri `src/constants/vocab.js` içindeki anahtarlardır (`ust_giyim`, `lacivert`, `duz`, `kis` …) (VG-05)

## Hata gövdesi

```json
{ "error": "kisa_kod", "message": "Kullanıcıya gösterilecek Türkçe açıklama" }
```

`message` doğrudan ekranda gösterilir. Yoksa durum koduna göre genel bir mesaj çıkar.

## Oturum ve hesap (ekranları 1. satırda)

| Yöntem | Yol | Gövde | Yanıt |
|---|---|---|---|
| POST | `/auth/register` | `{ email, password, name, kvkk_consent: true, style_prefs: [], color_prefs: [] }` | `{ token, user }` |
| POST | `/auth/login` | `{ email, password }` | `{ token, user }` |
| POST | `/auth/logout` | – | `204` |
| GET | `/me` | – | `user` |
| DELETE | `/me` | – | `204` (D1–D4'teki tüm veriler silinir, İG-15) |

`user`: `{ id, email, name, style_prefs, color_prefs, kvkk_consent_at }`

## Gardırop

| Yöntem | Yol | Gövde | Yanıt |
|---|---|---|---|
| GET | `/clothes?category=ust_giyim` | – (`category` isteğe bağlı) | `Clothing[]` (yeniden eskiye) |
| POST | `/clothes/predict` | multipart, alan adı `photo` | `Prediction` (kayıt **oluşmaz**) |
| POST | `/clothes` | `{ photo_key, category, color, pattern, season }` | `Clothing` |
| PATCH | `/clothes/{id}` | değişen alanlar | `Clothing` |
| DELETE | `/clothes/{id}` | – | `204` (S3'teki fotoğraf da silinir) |

```jsonc
// Clothing
{ "id": "…", "category": "ust_giyim", "color": "lacivert", "pattern": "duz", "season": "dort_mevsim",
  "photo_key": "clothes/…jpg", "photo_url": "https://…(süreli imzalı bağlantı, GG-04)", "created_at": "ISO-8601" }

// Prediction — POST /clothes/predict
{ "photo_key": "pending/…jpg", "photo_url": "https://…",
  "predicted": { "category": "ust_giyim", "color": "lacivert", "pattern": "duz", "season": "dort_mevsim" },
  "confidence": { "category": 0.91, "color": 0.84, "pattern": 0.77 } }   // confidence isteğe bağlı
```

Akış (Şekil 3.19): `predict` fotoğrafı yükler ve tahmin döndürür → kullanıcı onaylar/düzeltir
→ `POST /clothes` kaydı oluşturur. Onaylanmayan `pending/` fotoğrafları backend
belirli bir süre sonra silebilir. Desteklenmeyen tür → `415`, büyük dosya → `413` (GG-06).
Ön yüz de kontrol eder: JPG/PNG/WEBP, en fazla 10 MB.

## Hava durumu ve kombin

| Yöntem | Yol | Gövde | Yanıt |
|---|---|---|---|
| GET | `/weather?city=Eskişehir` | – | `Weather` |
| POST | `/outfits/recommend` | `{ event: "ofis", city: "Eskişehir" }` | `Recommendation` |
| POST | `/outfits/{id}/feedback` | `{ liked: true }` | `{ id, liked }` |

```jsonc
// Weather
{ "city": "Eskişehir", "temperature": 4, "precipitation": true, "condition": "yağmurlu" }

// Recommendation
{ "weather": Weather, "event": "ofis",
  "outfits": [ { "id": "…", "items": [Clothing, …], "reason": "Gerekçe metni (İG-11)",
                 "source": "gemini" | "rule", "liked": null } ] }
```

- `source: "rule"`: Gemini yanıt vermedi, kural tabanlı yedek kullanıldı (İG-14); kartta "Yedek öneri" rozeti çıkar.
- Gardıropta üst giyim, alt giyim veya ayakkabı eksikse (İG-13):
  `409 { "error": "missing_category", "missing": ["ayakkabi"], "message": "…" }`
  Ön yüz bu durumda hata yerine "eksik parça" ekranı ve "Kıyafet ekle" düğmesi gösterir.
- Etkinlik değerleri: `ders`, `ofis`, `bulusma`, `ozel_davet`, `spor`.
