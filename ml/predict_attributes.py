import cv2
import numpy as np
import torch
from PIL import Image, ImageOps
from sklearn.cluster import KMeans
from torchvision import transforms
from train_classifier import ClothingCNN
from vocab import CATEGORIES, COLORS, DEFAULT_SEASON_BY_CATEGORY


def _closest_color(rgb: tuple[int, int, int]) -> tuple[str, float]:
    best_name, best_dist = "siyah", float("inf")
    rgb_arr = np.array(rgb, dtype=np.float32)
    for name, ref in COLORS.items():
        dist = float(np.linalg.norm(rgb_arr - np.array(ref, dtype=np.float32)))
        if dist < best_dist:
            best_dist = dist
            best_name = name
    confidence = max(0.5, min(0.98, 1.0 - (best_dist / 442.0)))
    return best_name, round(confidence, 2)


def extract_dominant_color(image_path: str) -> tuple[str, float]:
    img = cv2.imread(image_path)
    img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    h, w, _ = img.shape
    crop = img[int(h * 0.2):int(h * 0.8), int(w * 0.2):int(w * 0.8)]
    pixels = crop.reshape(-1, 3)

    km = KMeans(n_clusters=3, n_init=5, random_state=42)
    labels = km.fit_predict(pixels)
    counts = np.bincount(labels)
    dominant_rgb = km.cluster_centers_[counts.argmax()]
    return _closest_color(tuple(dominant_rgb))


def extract_pattern(image_path: str) -> tuple[str, float]:
    gray = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
    gray = cv2.resize(gray, (128, 128))
    edges = cv2.Canny(gray, 80, 160)
    edge_density = float(np.mean(edges > 0))

    if edge_density < 0.04:
        return "duz", 0.85

    gx = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)
    ratio = (np.mean(np.abs(gx)) + 1e-5) / (np.mean(np.abs(gy)) + 1e-5)

    if 0.75 <= ratio <= 1.35 and edge_density > 0.10:
        return "kareli", 0.72
    if ratio > 1.5 or ratio < 0.65:
        return "cizgili", 0.74
    return "desenli", 0.68


def to_model_input(img: Image.Image) -> Image.Image:
    """Fashion-MNIST'te kıyafet siyah zemin üzerinde açık renklidir. Telefon
    fotoğraflarında zemin genelde açık olduğundan, kenarları açık görüntüler
    modele vermeden önce ters çevrilir."""
    gray = img.convert("L")
    arr = np.asarray(gray, dtype=np.float32)
    border = np.concatenate([arr[0], arr[-1], arr[:, 0], arr[:, -1]])
    return ImageOps.invert(gray) if border.mean() > 127 else gray


def predict_clothing(image_path: str, model_path: str = "model_category.pt") -> dict:
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model = ClothingCNN(len(CATEGORIES)).to(device)
    model.load_state_dict(torch.load(model_path, map_location=device))
    model.eval()

    tfm = transforms.Compose([
        transforms.Grayscale(num_output_channels=1),
        transforms.Resize((28, 28)),
        transforms.ToTensor(),
        transforms.Normalize((0.5,), (0.5,)),
    ])
    img = to_model_input(Image.open(image_path).convert("RGB"))
    x = tfm(img).unsqueeze(0).to(device)

    with torch.no_grad():
        probs = torch.softmax(model(x), dim=1)[0]
        idx = int(probs.argmax().item())
        cat_conf = round(float(probs[idx].item()), 2)

    category = CATEGORIES[idx]
    color, color_conf = extract_dominant_color(image_path)
    pattern, pattern_conf = extract_pattern(image_path)
    season = DEFAULT_SEASON_BY_CATEGORY[category]

    return {
        "predicted": {
            "category": category,
            "color": color,
            "pattern": pattern,
            "season": season,
        },
        "confidence": {
            "category": cat_conf,
            "color": color_conf,
            "pattern": pattern_conf,
        },
    }
