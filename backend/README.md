# Backend

FastAPI ve PostgreSQL ile yazılmış REST API.

## Çalıştırma
```bash
pip install -r requirements.txt
docker compose up -d
python -m uvicorn app.main:app --reload
```
API belgesi: http://localhost:8000/docs

## Testler
```bash
docker compose exec db createdb -U moda moda_test
python -m pytest
```

## Ayarlar
Ortam değişkenleri `.env.example` dosyasında. Fotoğraflar varsayılan olarak yerel diske, `STORAGE=s3` ile S3'e kaydedilir.

## Eksikler
Sınıflandırma modeli (`app/services/classifier.py`) ve Gemini bağlantısı (`app/services/recommender.py`) henüz eklenmedi.
