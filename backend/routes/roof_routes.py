import base64
import io
import json

import numpy as np

from flask import Blueprint, request, jsonify
from PIL import Image

from services.image_preprocessor import ImagePreprocessor
from services.roof_segmenter import RoofSegmenter
from services.area_calculator import AreaCalculator
from services.obstacle_detector import ObstacleDetector


roof_bp = Blueprint(
    "roof",
    __name__,
    url_prefix="/api"
)

segmenter = RoofSegmenter()


@roof_bp.post("/analyze-roof")
def analyze_roof():

    try:

        # 1. Validate uploaded image
        if "image" not in request.files:
            return jsonify({
                "success": False,
                "error": "No rooftop image provided."
            }), 400

        image_file = request.files["image"]

        if not image_file.filename:
            raise ValueError(
                "No image selected."
            )

        # 2. Load and preprocess image
        image = ImagePreprocessor.load_image(
            image_file
        )

        height, width = image.shape[:2]

        meters_per_pixel = float(
            request.form["meters_per_pixel"]
        )

        usable_percentage = float(
            request.form.get(
                "usable_percentage",
                70
            )
        )

        mode = request.form.get(
            "mode",
            "ai"
        )

        # 3. Perform rooftop segmentation
        if mode == "ai":

            x = float(request.form["x"])
            y = float(request.form["y"])

            mask, mask_score = segmenter.segment_roof(
                image,
                x,
                y
            )

        elif mode == "manual":

            points = json.loads(
                request.form["points"]
            )

            mask = segmenter.manual_segmentation(
                image,
                points
            )

            mask_score = None

        else:
            raise ValueError(
                "Invalid segmentation mode."
            )

        # 4. Read automatic obstacle configuration
        obstacle_setting = request.form.get(
            "detect_obstacles",
            "false"
        ).strip().lower()

        if obstacle_setting not in [
            "true",
            "false",
            "1",
            "0"
        ]:
            raise ValueError(
                "detect_obstacles must be true or false."
            )

        detect_obstacles = obstacle_setting in [
            "true",
            "1"
        ]

        automatic_mask = None
        automatic_regions = []
        contrast_threshold = None

        # 5. Automatic obstacle detection
        if detect_obstacles:

            contrast_threshold = int(
                request.form.get(
                    "obstacle_contrast_threshold",
                    22
                )
            )

            if not 10 <= contrast_threshold <= 40:
                raise ValueError(
                    "Obstacle contrast threshold must "
                    "be between 10 and 40."
                )

            automatic_mask, automatic_regions = (
                ObstacleDetector.detect_obstacles(
                    image,
                    mask,
                    contrast_threshold=contrast_threshold
                )
            )

        # 6. Read manually selected obstacles
        manual_rectangles = json.loads(
            request.form.get(
                "manual_obstacles",
                "[]"
            )
        )

        manual_mask, manual_regions = (
            ObstacleDetector.manual_obstacle_mask(
                mask,
                manual_rectangles
            )
        )

        # 7. Combine automatic and manual masks
        obstacle_mask = automatic_mask

        if manual_regions:

            if automatic_mask is None:

                obstacle_mask = manual_mask

            else:

                obstacle_mask = np.logical_or(
                    automatic_mask,
                    manual_mask
                )

        obstacles_enabled = (
            detect_obstacles
            or bool(manual_regions)
        )

        # 8. Calculate rooftop area
        area_results = (
            AreaCalculator.calculate_roof_area(
                mask,
                meters_per_pixel,
                usable_percentage,
                obstacle_mask=obstacle_mask
            )
        )

        # 9. Generate green rooftop visualization
        overlay = segmenter.create_overlay(
            image,
            mask
        )

        # Orange: automatic obstacle regions
        if detect_obstacles:

            overlay = (
                ObstacleDetector.add_obstacle_overlay(
                    image,
                    overlay,
                    automatic_mask,
                    color=(255, 127, 0)
                )
            )

        # Blue: manually selected regions
        if manual_regions:

            overlay = (
                ObstacleDetector.add_obstacle_overlay(
                    image,
                    overlay,
                    manual_mask,
                    color=(37, 99, 235)
                )
            )

        # 10. Determine obstacle detection method
        if detect_obstacles and manual_regions:

            obstacle_method = "hybrid"

        elif detect_obstacles:

            obstacle_method = (
                "opencv_multiscale_morphology"
            )

        elif manual_regions:

            obstacle_method = "manual_rectangles"

        else:

            obstacle_method = None

        # 11. Build structured obstacle response
        obstacle_results = {

            "enabled": obstacles_enabled,

            "automatic_enabled": detect_obstacles,

            "candidate_count": (
                len(automatic_regions)
                + len(manual_regions)
            ),

            "candidate_regions": (
                automatic_regions
                + manual_regions
            ),

            "automatic_candidate_count": (
                len(automatic_regions)
            ),

            "automatic_candidate_regions": (
                automatic_regions
            ),

            "manual_region_count": (
                len(manual_regions)
            ),

            "manual_regions": manual_regions,

            "contrast_threshold": contrast_threshold,

            "method": obstacle_method,

            "review_required": obstacles_enabled

        }

        # 12. Convert visualization to PNG
        overlay_image = Image.fromarray(
            overlay
        )

        buffer = io.BytesIO()

        overlay_image.save(
            buffer,
            format="PNG"
        )

        # 13. Encode image
        encoded_image = base64.b64encode(
            buffer.getvalue()
        ).decode("utf-8")

        # 14. Return structured API response
        return jsonify({

            "success": True,

            "segmentation_mode": mode,

            "mask_quality_score": mask_score,

            "image_width": width,

            "image_height": height,

            "area": area_results,

            "obstacle_detection": obstacle_results,

            "overlay_image": (
                "data:image/png;base64,"
                + encoded_image
            )

        }), 200

    except (ValueError, KeyError, TypeError) as exc:

        return jsonify({

            "success": False,

            "error": str(exc)

        }), 400

    except Exception:

        from flask import current_app

        current_app.logger.exception(
            "Rooftop analysis failed."
        )

        return jsonify({

            "success": False,

            "error": "Rooftop analysis failed."

        }), 500