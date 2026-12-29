"""Kıyafet sınıflandırma - ML modülü bağlı."""
import sys
import tempfile
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[3]
ML_DIR = ROOT_DIR / "ml"
if ML_DIR.exists() and str(ML_DIR) not in sys.path:
    sys.path.insert(0, str(ML_DIR))

from predict_attributes import predict_clothing

MODEL_PATH = ML_DIR / "model_category.pt"


def predict(image: bytes) -> dict | None:
    """Tahmini {"predicted": {...}, "confidence": {...}} biçiminde döndürür."""
    if not MODEL_PATH.exists():
        return None
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as tmp:
            tmp.write(image)
            tmp_path = tmp.name
        return predict_clothing(tmp_path, model_path=str(MODEL_PATH))
    except Exception:
        return None
    finally:
        if tmp_path:
            Path(tmp_path).unlink(missing_ok=True)


def get_classifier():
    return predict