import math


class SolarAssessment:

    @staticmethod
    def validate_number(name, value, allow_zero=False):
        """Validate numerical assessment inputs."""

        if isinstance(value, bool):
            raise ValueError(f"{name} must be a number.")

        try:
            value = float(value)
        except (TypeError, ValueError):
            raise ValueError(f"{name} must be a number.")

        if not math.isfinite(value):
            raise ValueError(f"{name} must be finite.")

        if allow_zero:
            if value < 0:
                raise ValueError(f"{name} cannot be negative.")
        elif value <= 0:
            raise ValueError(f"{name} must be greater than zero.")

        return value

    @staticmethod
    def assess(
        usable_roof_area_m2,
        consumption_kwh,
        panel_wattage=400,
        panel_area_m2=2.5,
        annual_yield=1200,
        billing_periods_per_year=12
    ):
        """Generate a preliminary commercial solar assessment."""

        validate = SolarAssessment.validate_number

        usable_roof_area_m2 = validate(
            "Usable roof area",
            usable_roof_area_m2,
            allow_zero=True
        )

        consumption_kwh = validate(
            "Electricity consumption",
            consumption_kwh
        )

        panel_wattage = validate(
            "Panel wattage",
            panel_wattage
        )

        panel_area_m2 = validate(
            "Panel area",
            panel_area_m2
        )

        annual_yield = validate(
            "Annual solar yield",
            annual_yield
        )

        billing_periods_per_year = validate(
            "Billing periods per year",
            billing_periods_per_year
        )

        # 1. Maximum rooftop solar system
        max_panels = math.floor(
            usable_roof_area_m2 / panel_area_m2
        )

        max_capacity_kw = (
            max_panels * panel_wattage / 1000
        )

        annual_generation_kwh = (
            max_capacity_kw * annual_yield
        )

        # 2. Estimated annual electricity demand
        annual_demand_kwh = (
            consumption_kwh * billing_periods_per_year
        )

        # 3. Compare generation and demand
        generation_demand_ratio = (
            annual_generation_kwh / annual_demand_kwh
        ) * 100

        annual_surplus_kwh = max(
            annual_generation_kwh - annual_demand_kwh,
            0
        )

        annual_shortfall_kwh = max(
            annual_demand_kwh - annual_generation_kwh,
            0
        )

        # 4. System sized to match annual demand
        target_capacity_kw = (
            annual_demand_kwh / annual_yield
        )

        target_panels = math.ceil(
            target_capacity_kw * 1000 / panel_wattage
        )

        target_roof_area_m2 = (
            target_panels * panel_area_m2
        )

        # 5. Roof-constrained demand-matched system
        suggested_panels = min(
            target_panels,
            max_panels
        )

        suggested_capacity_kw = (
            suggested_panels * panel_wattage / 1000
        )

        suggested_generation_kwh = (
            suggested_capacity_kw * annual_yield
        )

        fits_on_roof = target_panels <= max_panels

        # 6. Preliminary assessment status
        if max_panels == 0:
            status = "insufficient_roof_area"

        elif fits_on_roof:
            status = "annual_demand_match_possible"

        else:
            status = "partial_annual_demand_match"

        return {
            "annual_demand_kwh": round(
                annual_demand_kwh, 2
            ),

            "maximum_system": {
                "panel_count": max_panels,
                "capacity_kw_dc": round(
                    max_capacity_kw, 2
                ),
                "annual_generation_kwh": round(
                    annual_generation_kwh, 2
                ),
                "generation_demand_ratio_pct": round(
                    generation_demand_ratio, 2
                ),
                "annual_surplus_kwh": round(
                    annual_surplus_kwh, 2
                ),
                "annual_shortfall_kwh": round(
                    annual_shortfall_kwh, 2
                )
            },

            "demand_matched_system": {
                "target_capacity_kw_dc": round(
                    target_capacity_kw, 2
                ),
                "target_panel_count": target_panels,
                "required_roof_area_m2": round(
                    target_roof_area_m2, 2
                ),
                "fits_on_roof": fits_on_roof,
                "suggested_panel_count": suggested_panels,
                "suggested_capacity_kw_dc": round(
                    suggested_capacity_kw, 2
                ),
                "suggested_generation_kwh": round(
                    suggested_generation_kwh, 2
                )
            },

            "status": status,

            "assumptions": {
                "usable_roof_area_m2": usable_roof_area_m2,
                "consumption_kwh": consumption_kwh,
                "panel_wattage": panel_wattage,
                "panel_area_m2": panel_area_m2,
                "annual_yield_kwh_per_kw": annual_yield,
                "billing_periods_per_year": (
                    billing_periods_per_year
                )
            },

            "warnings": [
                "Roof area depends on the supplied image scale.",
                "Panel count is based on an area approximation, "
                "not a physical panel layout.",
                "Annual electricity demand is extrapolated "
                "from the provided billing period.",
                "Solar yield is an assumed value, "
                "not a location-specific production estimate.",
                "Annual generation does not represent actual "
                "self-consumption or electricity bill savings.",
                "Structural, shading and electrical feasibility "
                "require professional assessment."
            ]
        }