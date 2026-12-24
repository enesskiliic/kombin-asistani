from fastapi import APIRouter, Depends, HTTPException
from psycopg.errors import UniqueViolation

from ..config import settings
from ..db import get_db
from ..schemas import DeleteAccount, Login, ProfileUpdate, Register
from ..security import create_session, current_user, hash_password, verify_password
from ..services.storage import get_storage

router = APIRouter(prefix="/api", tags=["hesap"])


def public(user):
    keys = ("name", "email", "style_prefs", "color_prefs", "kvkk_consent_at",
            "kvkk_version", "photo_training_consent")
    return {"id": str(user["id"]), **{k: user[k] for k in keys}}


@router.post("/auth/register")
def register(body: Register, db=Depends(get_db)):
    if not body.kvkk_consent:
        raise HTTPException(400, "KVKK açık rızası olmadan hesap oluşturulamaz")
    email = body.email.lower()
    try:
        user = db.execute(
            "INSERT INTO users (name, email, password_hash, style_prefs, color_prefs, "
            "kvkk_version, photo_training_consent) "
            "VALUES (%s, %s, %s, %s, %s, %s, %s) RETURNING *",
            (body.name.strip() or email.split("@")[0], email, hash_password(body.password),
             [s.value for s in body.style_prefs], [c.value for c in body.color_prefs],
             body.kvkk_version, body.photo_training_consent)).fetchone()
    except UniqueViolation:
        raise HTTPException(409, "Bu e-posta zaten kayıtlı")
    return {"token": create_session(db, user["id"]), "user": public(user)}


@router.post("/auth/login")
def login(body: Login, db=Depends(get_db)):
    user = db.execute("SELECT *, locked_until > now() AS locked FROM users WHERE email = %s",
                      (body.email.lower(),)).fetchone()
    if user and user["locked"]:
        raise HTTPException(429, "Çok fazla hatalı deneme, daha sonra tekrar dene")
    if not user or not verify_password(body.password, user["password_hash"]):
        if user:
            db.execute(
                "UPDATE users SET "
                "locked_until = CASE WHEN failed_logins + 1 >= %(max)s "
                "  THEN now() + make_interval(mins => %(mins)s) END, "
                "failed_logins = CASE WHEN failed_logins + 1 >= %(max)s "
                "  THEN 0 ELSE failed_logins + 1 END WHERE id = %(id)s",
                {"max": settings.max_failed_logins, "mins": settings.lock_minutes,
                 "id": user["id"]})
        raise HTTPException(401, "E-posta veya parola hatalı")
    db.execute("UPDATE users SET failed_logins = 0, locked_until = NULL WHERE id = %s",
               (user["id"],))
    return {"token": create_session(db, user["id"]), "user": public(user)}


@router.post("/auth/logout", status_code=204)
def logout(user=Depends(current_user), db=Depends(get_db)):
    db.execute("DELETE FROM sessions WHERE token_hash = %s", (user["token_hash"],))


@router.get("/me")
def me(user=Depends(current_user)):
    return public(user)


@router.patch("/me")
def update_me(body: ProfileUpdate, user=Depends(current_user), db=Depends(get_db)):
    data = body.model_dump(exclude_none=True, mode="json")
    if data:
        columns = ", ".join(f"{name} = %s" for name in data)
        user = db.execute(f"UPDATE users SET {columns} WHERE id = %s RETURNING *",
                          (*data.values(), user["id"])).fetchone()
    return public(user)


@router.get("/me/data-summary")
def data_summary(user=Depends(current_user), db=Depends(get_db)):
    return db.execute(
        "SELECT (SELECT count(*) FROM items WHERE user_id = %(id)s) AS clothes, "
        "(SELECT count(*) FROM outfits WHERE user_id = %(id)s) AS outfits, "
        "(SELECT count(feedback) FROM outfits WHERE user_id = %(id)s) AS feedback",
        {"id": user["id"]}).fetchone()


def delete_photos(storage, user_id):
    try:
        storage.delete_prefix(f"users/{user_id}/")
    except Exception:
        raise HTTPException(502, "Fotoğraflar silinemedi, tekrar deneyin")


@router.delete("/me/data")
def delete_data(user=Depends(current_user), db=Depends(get_db), storage=Depends(get_storage)):
    delete_photos(storage, user["id"])
    with db.transaction():
        for table in ("outfits", "items", "uploads"):
            db.execute(f"DELETE FROM {table} WHERE user_id = %s", (user["id"],))
    return {"clothes": 0, "outfits": 0, "feedback": 0}


@router.delete("/me", status_code=204)
def delete_account(body: DeleteAccount, user=Depends(current_user), db=Depends(get_db),
                   storage=Depends(get_storage)):
    if not verify_password(body.password, user["password_hash"]):
        raise HTTPException(403, "Şifre hatalı. Hesap silinmedi.")
    delete_photos(storage, user["id"])
    db.execute("DELETE FROM users WHERE id = %s", (user["id"],))
