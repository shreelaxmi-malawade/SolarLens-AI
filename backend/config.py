
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent


class Config:

    # Flask configuration
    HOST = "127.0.0.1"
    PORT = 5000
    DEBUG = True

    # Maximum request size: 20 MB
    MAX_CONTENT_LENGTH = 20 * 1024 * 1024

    # MobileSAM configuration
    MODEL_DIR = BASE_DIR / "models"
    SAM_CHECKPOINT = MODEL_DIR / "mobile_sam.pt"
    SAM_MODEL_TYPE = "vit_t"
    DEVICE = "cpu"

    # Tesseract configuration
    TESSERACT_PATH = os.getenv(
        "TESSERACT_CMD",
        r"C:\Program Files\Tesseract-OCR\tesseract.exe"
    )

    # Supported document formats
    ALLOWED_IMAGE_EXTENSIONS = {
        "png", "jpg", "jpeg", "webp"
    }

    ALLOWED_DOCUMENT_EXTENSIONS = {
        "pdf", "png", "jpg", "jpeg"
    }

    # Development frontend origins
    FRONTEND_ORIGINS = [
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ]
