
import base64
import io
import json

from flask import Blueprint, request, jsonify
from PIL import Image

from services.image_preprocessor import ImagePreprocessor
from services.roof_segmenter import RoofSegmenter
from services.area_calculator import AreaCalculator


roof_bp = Blueprint(
    "roof",
    __name__,
    url_prefix="/api"
)

segmenter = RoofSegmenter()


@roof_bp.post("/analyze-roof")
def analyze_roof():

    try:

        if "image" not in request.files:
            return jsonify({
                "success": False,
                "error": "No rooftop image provided."
            }), 400

        image_file = request.files["image"]

        if not image_file.filename:
            raise ValueError("No image selected.")

        # Load and preprocess uploaded image
        image = ImagePreprocessor.load_image(image_file)

        height, width = image.shape[:2]

        meters_per_pixel = float(
            request.form["meters_per_pixel"]
        )

        usable_percentage = float(
            request.form.get("usable_percentage", 70)
        )

        mode = request.form.get("mode", "ai")

        # Perform rooftop segmentation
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

        # Calculate rooftop area
        area_results = AreaCalculator.calculate_roof_area(
            mask,
            meters_per_pixel,
            usable_percentage
        )

        # Generate segmentation visualization
        overlay = segmenter.create_overlay(image, mask)

        overlay_image = Image.fromarray(overlay)

        buffer = io.BytesIO()

        overlay_image.save(
            buffer,
            format="PNG"
        )

        encoded_image = base64.b64encode(
            buffer.getvalue()
        ).decode("utf-8")

        # Return structured API response
        return jsonify({
            "success": True,
            "segmentation_mode": mode,
            "mask_quality_score": mask_score,
            "image_width": width,
            "image_height": height,
            "area": area_results,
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
