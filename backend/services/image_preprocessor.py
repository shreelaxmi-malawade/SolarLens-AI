
import io
import numpy as np

from PIL import Image, ImageOps, UnidentifiedImageError


class ImagePreprocessor:

    MAX_PIXELS = 12_000_000

    @staticmethod
    def load_image(file):

        try:
            with Image.open(io.BytesIO(file.read())) as image:

                width, height = image.size

                if width * height > ImagePreprocessor.MAX_PIXELS:
                    raise ValueError(
                        "Image resolution is too large."
                    )

                # Correct image orientation
                image = ImageOps.exif_transpose(image)

                # Convert to RGB format
                image = image.convert("RGB")

                # Convert to NumPy array
                image_array = np.array(image)

            return image_array

        except UnidentifiedImageError as exc:
            raise ValueError(
                "Unable to read the uploaded image."
            ) from exc
