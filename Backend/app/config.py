import os
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent.parent  # Backend/
PROJECT_ROOT = BASE_DIR.parent  # Plant_Diases_prediction/
MODEL_ARTIFACTS_DIR = PROJECT_ROOT / "Model_Artifacts"


def _load_dotenv(env_path: Path) -> None:
    """Load key=value pairs from .env into os.environ if not already set."""
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        key = key.strip()
        val = val.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = val


_load_dotenv(PROJECT_ROOT / ".env")
_load_dotenv(BASE_DIR / ".env")


class Config:
    """Application configuration loaded from environment with safe defaults."""

    DEBUG = os.getenv("FLASK_DEBUG", "false").lower() == "true"
    HOST = os.getenv("FLASK_HOST", "0.0.0.0")
    PORT = int(os.getenv("FLASK_PORT", "5000"))

    # File upload constraints
    MAX_CONTENT_LENGTH = int(os.getenv("MAX_UPLOAD_BYTES", str(10 * 1024 * 1024)))  # 10 MB
    ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "webp"}

    # Model & artifacts
    MODEL_PATH = Path(os.getenv("MODEL_PATH", str(MODEL_ARTIFACTS_DIR / "plantcare_ai_model.pth")))
    CLASS_MAPPING_PATH = Path(
        os.getenv("CLASS_MAPPING_PATH", str(MODEL_ARTIFACTS_DIR / "class_mapping.json"))
    )
    PREPROCESSING_PATH = Path(
        os.getenv("PREPROCESSING_PATH", str(MODEL_ARTIFACTS_DIR / "preprocessing.json"))
    )

    # Disease knowledge store
    DISEASE_KNOWLEDGE_PATH = Path(
        os.getenv(
            "DISEASE_KNOWLEDGE_PATH",
            str(BASE_DIR / "app" / "data" / "disease_knowledge.json"),
        )
    )

    # Default farming PDF for the Farming Assistant Chatbot
    FARMING_PDF_PATH = Path(
        os.getenv(
            "FARMING_PDF_PATH",
            str(BASE_DIR / "app" / "data" / "farming_guide.pdf"),
        )
    )

    # Prediction uncertainty & OOD thresholds
    UNCERTAIN_THRESHOLD = float(os.getenv("UNCERTAIN_THRESHOLD", "0.60"))
    HIGH_CONFIDENCE_THRESHOLD = float(os.getenv("HIGH_CONFIDENCE_THRESHOLD", "0.80"))
    MIN_CONFIDENCE_MARGIN = float(os.getenv("MIN_CONFIDENCE_MARGIN", "0.15"))
    MAX_NORMALIZED_ENTROPY = float(os.getenv("MAX_NORMALIZED_ENTROPY", "0.55"))
    MIN_FOLIAGE_RATIO = float(os.getenv("MIN_FOLIAGE_RATIO", "0.08"))
    MIN_DETAIL_STD = float(os.getenv("MIN_DETAIL_STD", "6.0"))

    # Rate limiting (requests per minute per IP on heavy endpoints)
    RATE_LIMIT_PER_MINUTE = int(os.getenv("RATE_LIMIT_PER_MINUTE", "30"))

    # CORS
    CORS_ORIGINS = os.getenv("CORS_ORIGINS", "*")

    # Optional LLM explanation provider (groq | gemini | none)
    LLM_PROVIDER = os.getenv("LLM_PROVIDER", "none").lower()
    LLM_API_KEY = os.getenv("LLM_API_KEY", "")
    LLM_MODEL = os.getenv("LLM_MODEL", "")
