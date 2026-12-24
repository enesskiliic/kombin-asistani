from enum import Enum

from pydantic import BaseModel, EmailStr, Field, field_validator


def _values(name: str, values: str):
    return Enum(name, {v: v for v in values.split()}, type=str)


Category = _values("Category", "ust_giyim alt_giyim ayakkabi dis_giyim")
Color = _values("Color", "siyah beyaz gri lacivert mavi kirmizi yesil sari turuncu pembe mor kahverengi bej")
Pattern = _values("Pattern", "duz cizgili kareli desenli cicekli puantiyeli")
Season = _values("Season", "yaz kis ara dort_mevsim")
Style = _values("Style", "gunluk klasik spor sik minimal sokak bohem")
Event = _values("Event", "ders ofis bulusma ozel_davet spor")


def _check_password_bytes(v: str) -> str:
    if len(v.encode()) > 72:
        raise ValueError("Parola en fazla 72 bayt olabilir")
    return v


class Register(BaseModel):
    name: str = Field("", max_length=50)
    email: EmailStr
    password: str = Field(min_length=8)
    kvkk_consent: bool
    kvkk_version: str = Field("1.0", max_length=20)
    photo_training_consent: bool = False
    style_prefs: list[Style] = []
    color_prefs: list[Color] = []

    _pw = field_validator("password")(_check_password_bytes)


class Login(BaseModel):
    email: EmailStr
    password: str

    _pw = field_validator("password")(_check_password_bytes)


class ProfileUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=50)
    style_prefs: list[Style] | None = None
    color_prefs: list[Color] | None = None
    photo_training_consent: bool | None = None


class DeleteAccount(BaseModel):
    password: str

    _pw = field_validator("password")(_check_password_bytes)


class ClothingCreate(BaseModel):
    photo_key: str
    category: Category
    color: Color
    pattern: Pattern
    season: Season = Season.dort_mevsim


class ClothingUpdate(BaseModel):
    category: Category | None = None
    color: Color | None = None
    pattern: Pattern | None = None
    season: Season | None = None


class RecommendRequest(BaseModel):
    event: Event
    city: str = Field(min_length=2, max_length=80)


class Feedback(BaseModel):
    liked: bool
