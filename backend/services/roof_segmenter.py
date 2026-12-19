
import threading

import numpy as np
import torch
import cv2

from mobile_sam import sam_model_registry, SamPredictor
from shapely.geometry import Polygon

from config import Config


class RoofSegmenter:

    def __init__(self):

        self.predictor = None
        self.lock = threading.Lock()

    def _load_model(self):

        if self.predictor is None:

            print("Loading MobileSAM model...")

            model = sam_model_registry[
                Config.SAM_MODEL_TYPE
            ](
                checkpoint=str(Config.SAM_CHECKPOINT)
            )

            model.to(device=Config.DEVICE)
            model.eval()

            self.predictor = SamPredictor(model)

            print("MobileSAM model loaded successfully.")

    def segment_roof(self, image, x, y):

        height, width = image.shape[:2]

        if not (0 <= x < width and 0 <= y < height):
            raise ValueError(
                "Selected point is outside the image."
            )

        # MobileSAM uses x, y coordinates
        point_coords = np.array([[x, y]])

        # Label 1 indicates a foreground point
        point_labels = np.array([1])

        # Protect predictor state during inference
        with self.lock:

            self._load_model()

            try:
                with torch.inference_mode():

                    self.predictor.set_image(image)

                    masks, scores, _ = self.predictor.predict(
                        point_coords=point_coords,
                        point_labels=point_labels,
                        multimask_output=True
                    )

                # Select the mask with the highest score
                best_index = int(np.argmax(scores))

                best_mask = masks[best_index]
                mask_score = float(scores[best_index])

            finally:
                self.predictor.reset_image()

        return best_mask, mask_score

    @staticmethod
    def manual_segmentation(image, points):

        height, width = image.shape[:2]

        if len(points) < 3:
            raise ValueError(
                "At least three boundary points are required."
            )

        for x, y in points:
            if not (0 <= x < width and 0 <= y < height):
                raise ValueError(
                    "A boundary point is outside the image."
                )

        polygon = Polygon(points)

        if not polygon.is_valid or polygon.area <= 0:
            raise ValueError(
                "The rooftop polygon is invalid."
            )

        mask = np.zeros(
            (height, width),
            dtype=np.uint8
        )

        polygon_points = np.array(
            points,
            dtype=np.int32
        )

        cv2.fillPoly(
            mask,
            [polygon_points],
            1
        )

        return mask.astype(bool)

    @staticmethod
    def create_overlay(image, mask):

        overlay = image.copy()

        # Green color in RGB format
        color = np.array([0, 220, 80])

        # Apply transparent mask
        overlay[mask] = (
            0.55 * overlay[mask]
            + 0.45 * color
        ).astype(np.uint8)

        # Extract mask boundaries
        binary_mask = mask.astype(np.uint8) * 255

        contours, _ = cv2.findContours(
            binary_mask,
            cv2.RETR_EXTERNAL,
            cv2.CHAIN_APPROX_SIMPLE
        )

        # Draw rooftop boundaries
        cv2.drawContours(
            overlay,
            contours,
            -1,
            (0, 255, 0),
            2
        )

        return overlay
