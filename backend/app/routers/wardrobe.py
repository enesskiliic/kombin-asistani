import io
import uuid

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from PIL import Image, ImageOps

from ..config import settings
from ..db import get_db
from ..schemas import Category, ClothingCreate, ClothingUpdate
from ..security import current_user
from ..services.classifier import get_classifier
from ..services.storage import get_storage

router = APIRouter(prefix="/api", tags=["gardırop"])


def to_item(row, storage):
    return {"id": str(row["id"]), "photo_key": row["photo_key"],
            **{k: row[k] for k in ("category", "color", "pattern", "season", "created_at")},
            "photo_url": storage.url(row["photo_key"])}


def clean_image(data: bytes) -> bytes:
    try:
        img = Image.open(io.BytesIO(data))
        if img.format not in ("JPEG", "PNG", "WEBP") or img.width * img.height > 40_000_000:
            raise ValueError
        img = ImageOps.exif_transpose(img).convert("RGB")
        img.thumbnail((1600, 1600))
        out = io.BytesIO()
        img.save(out, "JPEG", quality=85)
        return out.getvalue()
    except Exception:
        raise HTTPException(415, "Desteklenmeyen görsel. JPEG, PNG veya WEBP yükle")


@router.post("/clothes/predict")
def predict_clothing(photo: UploadFile = File(...), user=Depends(current_user), db=Depends(get_db),
           storage=Depends(get_storage), classify=Depends(get_classifier)):
    data = photo.file.read(settings.max_upload_bytes + 1)
    if len(data) > settings.max_upload_bytes:
        raise HTTPException(413, "Fotoğraf en fazla 10 MB olabilir")
    image = clean_image(data)
    upload_id = uuid.uuid4()
    key = f"users/{user['id']}/{upload_id.hex}.jpg"
    try:
        storage.save(key, image)
    except Exception:
        raise HTTPException(502, "Fotoğraf depoya yüklenemedi")
    db.execute("INSERT INTO uploads (id, user_id, photo_key) VALUES (%s, %s, %s)",
               (upload_id, user["id"], key))
    try:
        result = classify(image) or {}
    except Exception:
        result = {}
    # Sınıflandırıcı {"predicted": {...}, "confidence": {...}} döndürür (API_SOZLESMESI.md)
    predicted = {"pattern": "duz", "season": "dort_mevsim", **(result.get("predicted") or {})}
    response = {"photo_key": key, "photo_url": storage.url(key), "predicted": predicted}
    if result.get("confidence"):
        response["confidence"] = result["confidence"]
    return response


@router.post("/clothes")
def create_item(body: ClothingCreate, user=Depends(current_user), db=Depends(get_db),
                storage=Depends(get_storage)):
    with db.transaction():
        pending = db.execute(
            "DELETE FROM uploads WHERE photo_key = %s AND user_id = %s RETURNING photo_key",
            (body.photo_key, user["id"])).fetchone()
        if not pending:
            raise HTTPException(404, "Fotoğraf bulunamadı, lütfen tekrar yükleyin")
        row = db.execute(
            "INSERT INTO items (user_id, category, color, pattern, season, photo_key) "
            "VALUES (%s, %s, %s, %s, %s, %s) RETURNING *",
            (user["id"], body.category.value, body.color.value, body.pattern.value,
             body.season.value, pending["photo_key"])).fetchone()
    return to_item(row, storage)


@router.get("/clothes")
def list_items(category: Category | None = None, user=Depends(current_user),
               db=Depends(get_db), storage=Depends(get_storage)):
    value = category.value if category else None
    rows = db.execute(
        "SELECT * FROM items WHERE user_id = %s AND (%s::text IS NULL OR category = %s) "
        "ORDER BY created_at DESC, id DESC", (user["id"], value, value)).fetchall()
    return [to_item(r, storage) for r in rows]


@router.patch("/clothes/{item_id}")
def update_item(item_id: int, body: ClothingUpdate, user=Depends(current_user),
                db=Depends(get_db), storage=Depends(get_storage)):
    values = [v.value if v else None
              for v in (body.category, body.color, body.pattern, body.season)]
    row = db.execute(
        "UPDATE items SET category = COALESCE(%s, category), color = COALESCE(%s, color), "
        "pattern = COALESCE(%s, pattern), season = COALESCE(%s, season) "
        "WHERE id = %s AND user_id = %s RETURNING *",
        (*values, item_id, user["id"])).fetchone()
    if not row:
        raise HTTPException(404, "Kıyafet bulunamadı")
    return to_item(row, storage)


@router.delete("/clothes/{item_id}", status_code=204)
def delete_item(item_id: int, user=Depends(current_user), db=Depends(get_db),
                storage=Depends(get_storage)):
    with db.transaction():
        row = db.execute("SELECT photo_key FROM items WHERE id = %s AND user_id = %s "
                         "FOR UPDATE", (item_id, user["id"])).fetchone()
        if not row:
            raise HTTPException(404, "Kıyafet bulunamadı")
        try:
            storage.delete(row["photo_key"])
        except Exception:
            raise HTTPException(502, "Fotoğraf silinemedi, tekrar dene")
        db.execute("DELETE FROM outfits WHERE id IN "
                   "(SELECT outfit_id FROM outfit_items WHERE item_id = %s)", (item_id,))
        db.execute("DELETE FROM items WHERE id = %s", (item_id,))
