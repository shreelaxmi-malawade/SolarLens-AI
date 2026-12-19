
import math
import numpy as np


class AreaCalculator:

    @staticmethod
    def calculate_roof_area(
        mask,
        meters_per_pixel,
        usable_percentage=70
    ):

        if (
            not math.isfinite(meters_per_pixel)
            or meters_per_pixel <= 0
        ):
            raise ValueError(
                "Meters per pixel must be a positive number."
            )

        if (
            not math.isfinite(usable_percentage)
            or not 0 <= usable_percentage <= 100
        ):
            raise ValueError(
                "Usable percentage must be between 0 and 100."
            )

        # Count the segmented pixels
        roof_pixels = int(np.count_nonzero(mask))

        if roof_pixels == 0:
            raise ValueError("The rooftop mask is empty.")

        # Convert pixel area into square meters
        pixel_area = meters_per_pixel ** 2

        total_roof_area = roof_pixels * pixel_area

        # Estimate usable installation area
        usable_roof_area = (
            total_roof_area * usable_percentage / 100
        )

        return {
            "roof_pixels": roof_pixels,
            "meters_per_pixel": meters_per_pixel,
            "total_roof_area_m2": round(total_roof_area, 2),
            "usable_percentage": usable_percentage,
            "usable_roof_area_m2": round(usable_roof_area, 2)
        }
