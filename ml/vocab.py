# Standart etiket sozlugu (frontend/src/constants/vocab.js ile birebir uyumlu)

CATEGORIES = ["ust_giyim", "alt_giyim", "ayakkabi", "dis_giyim"]
REQUIRED_CATEGORIES = ["ust_giyim", "alt_giyim", "ayakkabi"]

COLORS = {
    "siyah": (28, 28, 28),
    "beyaz": (245, 245, 245),
    "gri": (138, 141, 145),
    "lacivert": (31, 42, 90),
    "mavi": (59, 125, 216),
    "kirmizi": (200, 48, 44),
    "yesil": (58, 138, 79),
    "sari": (232, 197, 71),
    "turuncu": (224, 123, 46),
    "pembe": (229, 143, 176),
    "mor": (123, 79, 160),
    "kahverengi": (111, 74, 47),
    "bej": (217, 199, 167),
}

PATTERNS = ["duz", "cizgili", "kareli", "desenli", "cicekli", "puantiyeli"]
SEASONS = ["yaz", "kis", "ara", "dort_mevsim"]

DEFAULT_SEASON_BY_CATEGORY = {
    "ust_giyim": "dort_mevsim",
    "alt_giyim": "dort_mevsim",
    "ayakkabi": "dort_mevsim",
    "dis_giyim": "kis",
}

EVENTS = ["ders", "ofis", "bulusma", "ozel_davet", "spor"]
STYLES = ["gunluk", "klasik", "spor", "sik", "minimal", "sokak", "bohem"]

# Fashion-MNIST (0-9) siniflarini proje kategorilerine esleme
FASHION_MNIST_TO_CATEGORY = {
    0: "ust_giyim",  # T-shirt/top
    1: "alt_giyim",  # Trouser
    2: "ust_giyim",  # Pullover
    3: "ust_giyim",  # Dress
    4: "dis_giyim",  # Coat
    5: "ayakkabi",   # Sandal
    6: "ust_giyim",  # Shirt
    7: "ayakkabi",   # Sneaker
    8: "ust_giyim",  # Bag (model disiysa elenebilir)
    9: "ayakkabi",   # Ankle boot
}
