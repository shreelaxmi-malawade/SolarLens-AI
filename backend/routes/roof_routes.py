import base64
import io
import json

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
            raise ValueError("No image selected.")

        # 2. Load and preprocess uploaded image
        image = ImagePreprocessor.load_image(image_file)

        height, width = image.shape[:2]

        meters_per_pixel = float(
            request.form["meters_per_pixel"]
        )

        usable_percentage = float(
            request.form.get("usable_percentage", 70)
        )

        mode = request.form.get("mode", "ai")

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
            raise ValueError("Invalid segmentation mode.")

        # 4. Read optional obstacle detection setting
        obstacle_setting = request.form.get(
            "detect_obstacles",
            "false"
        ).strip().lower()

        if obstacle_setting not in [
            "true", "false", "1", "0"
        ]:
            raise ValueError(
                "detect_obstacles must be true or false."
            )

        detect_obstacles = obstacle_setting in [
            "true", "1"
        ]

        obstacle_mask = None

        candidate_regions = []

        contrast_threshold = None

        # 5. Detect potential rooftop obstacles
        if detect_obstacles:

            # Read configurable contrast threshold
            contrast_threshold = int(
                request.form.get(
                    "obstacle_contrast_threshold",
                    22
                )
            )

            # Validate threshold
            if not 10 <= contrast_threshold <= 40:
                raise ValueError(
                    "Obstacle contrast threshold must be "
                    "between 10 and 40."
                )

            # Run obstacle candidate detection
            obstacle_mask, candidate_regions = (
                ObstacleDetector.detect_obstacles(
                    image,
                    mask,
                    contrast_threshold=contrast_threshold
                )
            )

        # 6. Calculate rooftop area
        area_results = AreaCalculator.calculate_roof_area(
            mask,
            meters_per_pixel,
            usable_percentage,
            obstacle_mask=obstacle_mask
        )

        # 7. Generate green rooftop visualization
        overlay = segmenter.create_overlay(
            image,
            mask
        )

        # 8. Add orange obstacle visualization
        if detect_obstacles:

            overlay = ObstacleDetector.add_obstacle_overlay(
                image,
                overlay,
                obstacle_mask
            )

        # 9. Build obstacle detection response
        obstacle_results = {
            "enabled": detect_obstacles,

            "candidate_count": len(candidate_regions),

            "candidate_regions": candidate_regions,

            "contrast_threshold": contrast_threshold,

            "method": (
                "opencv_multiscale_morphology"
                if detect_obstacles
                else None
            ),

            "review_required": detect_obstacles
        }

        # 10. Convert overlay to PNG
        overlay_image = Image.fromarray(overlay)

        buffer = io.BytesIO()

        overlay_image.save(
            buffer,
            format="PNG"
        )

        # 11. Encode image as Base64
        encoded_image = base64.b64encode(
            buffer.getvalue()
        ).decode("utf-8")

        # 12. Return structured API response
        return jsonify({
            "success": True,

            "segmentation_mode": mode,

            "mask_quality_score": mask_score,

            "image_width": width,

            "image_height": height,

            "area": area_results,

            "obstacle_detection": obstacle_results,

            "overlay_image": (
                "data:image/png;base64," + encoded_image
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