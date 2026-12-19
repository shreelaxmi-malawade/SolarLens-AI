
import pymupdf
import numpy as np

from pathlib import Path
from PIL import Image

from services.ocr_engine import OCREngine
from services.image_preprocessor import ImagePreprocessor


class DocumentProcessor:

    MAX_PDF_PAGES = 8

    def __init__(self):

        self.ocr_engine = OCREngine()

    def process_document(self, file):

        extension = Path(
            file.filename
        ).suffix.lower()

        if extension == ".pdf":

            return self._process_pdf(file)

        elif extension in {
            ".png", ".jpg", ".jpeg"
        }:

            return self._process_image(file)

        raise ValueError(
            "Unsupported document format."
        )

    def _process_pdf(self, file):

        pdf_bytes = file.read()

        document = pymupdf.open(
            stream=pdf_bytes,
            filetype="pdf"
        )

        page_results = []

        with document:

            if document.needs_pass:

                raise ValueError(
                    "Password-protected PDFs are not supported."
                )

            if len(document) > self.MAX_PDF_PAGES:

                raise ValueError(
                    "PDF exceeds the maximum of 8 pages."
                )

            for page_number, page in enumerate(document):

                # Attempt direct PDF text extraction
                text = page.get_text().strip()

                if len(text) >= 50:

                    extraction_method = "direct_pdf_text"

                else:

                    # Convert scanned PDF page to RGB image
                    pixmap = page.get_pixmap(
                        dpi=150,
                        colorspace=pymupdf.csRGB,
                        alpha=False
                    )

                    image = Image.frombytes(
                        "RGB",
                        (pixmap.width, pixmap.height),
                        pixmap.samples
                    )

                    image_array = np.array(image)

                    text = self.ocr_engine.extract_text(
                        image_array
                    )

                    extraction_method = "ocr"

                page_results.append({
                    "page_number": page_number + 1,
                    "method": extraction_method,
                    "text": text
                })

        combined_text = "\n\n".join(
            page["text"]
            for page in page_results
        )

        return {
            "text": combined_text,
            "page_count": len(page_results),
            "pages": page_results
        }

    def _process_image(self, file):

        image = ImagePreprocessor.load_image(file)

        text = self.ocr_engine.extract_text(image)

        return {
            "text": text,
            "page_count": 1,
            "pages": [
                {
                    "page_number": 1,
                    "method": "ocr",
                    "text": text
                }
            ]
        }
