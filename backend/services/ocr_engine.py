
import cv2
import pytesseract
import numpy as np

from pathlib import Path
from config import Config


class OCREngine:

    def __init__(self):

        tesseract_path = Path(Config.TESSERACT_PATH)

        if tesseract_path.is_file():

            pytesseract.pytesseract.tesseract_cmd = (
                str(tesseract_path)
            )

    @staticmethod
    def preprocess_image(image):

        # Convert RGB image to grayscale
        gray = cv2.cvtColor(
            image,
            cv2.COLOR_RGB2GRAY
        )

        # Reduce image noise
        denoised = cv2.medianBlur(gray, 3)

        # Improve text and background separation
        _, processed = cv2.threshold(
            denoised,
            0,
            255,
            cv2.THRESH_BINARY + cv2.THRESH_OTSU
        )

        return processed

    def extract_text(self, image):

        processed_image = self.preprocess_image(image)

        text = pytesseract.image_to_string(
            processed_image,
            lang="eng",
            config="--oem 3 --psm 3",
            timeout=30
        )

        return text.strip()
