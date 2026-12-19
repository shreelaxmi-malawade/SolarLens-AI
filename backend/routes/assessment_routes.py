from flask import Blueprint, request, jsonify, current_app

from services.solar_assessment import SolarAssessment


assessment_bp = Blueprint(
    "assessment",
    __name__,
    url_prefix="/api"
)


@assessment_bp.route("/solar-assessment", methods=["POST"])
def solar_assessment():

    try:
        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({
                "success": False,
                "error": "A valid JSON object is required."
            }), 400

        required_fields = [
            "usable_roof_area_m2",
            "consumption_kwh"
        ]

        missing_fields = [
            field
            for field in required_fields
            if field not in data
        ]

        if missing_fields:
            return jsonify({
                "success": False,
                "error": (
                    "Missing required fields: "
                    + ", ".join(missing_fields)
                )
            }), 400

        result = SolarAssessment.assess(
            usable_roof_area_m2=data["usable_roof_area_m2"],
            consumption_kwh=data["consumption_kwh"],
            panel_wattage=data.get("panel_wattage", 400),
            panel_area_m2=data.get("panel_area_m2", 2.5),
            annual_yield=data.get("annual_yield", 1200),
            billing_periods_per_year=data.get(
                "billing_periods_per_year", 12
            )
        )

        return jsonify({
            "success": True,
            "assessment": result
        }), 200

    except ValueError as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 400

    except Exception:
        current_app.logger.exception(
            "Solar assessment failed"
        )

        return jsonify({
            "success": False,
            "error": "Unable to complete solar assessment."
        }), 500