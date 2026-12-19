import math
import numpy as np


class AreaCalculator:

    @staticmethod
    def calculate_roof_area(
        mask,
        meters_per_pixel,
        usable_percentage=70,
        obstacle_mask=None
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

        roof_mask = np.asarray(
            mask,
            dtype=bool
        )

        roof_pixels = int(
            np.count_nonzero(roof_mask)
        )

        if roof_pixels == 0:
            raise ValueError(
                "The rooftop mask is empty."
            )

        # Convert pixel area into square meters
        pixel_area = meters_per_pixel ** 2

        total_roof_area = (
            roof_pixels * pixel_area
        )

        obstacle_pixels = 0

        # Calculate potential obstacle area
        if obstacle_mask is not None:

            obstacle_mask = np.asarray(
                obstacle_mask,
                dtype=bool
            )

            if obstacle_mask.shape != roof_mask.shape:
                raise ValueError(
                    "Obstacle and rooftop mask dimensions must match."
                )

            # Only count obstacles inside the rooftop
            valid_obstacles = (
                obstacle_mask & roof_mask
            )

            obstacle_pixels = int(
                np.count_nonzero(valid_obstacles)
            )

        # Remove candidate obstacle footprints
        remaining_pixels = (
            roof_pixels - obstacle_pixels
        )

        obstacle_area = (
            obstacle_pixels * pixel_area
        )

        remaining_roof_area = (
            remaining_pixels * pixel_area
        )

        # Apply an additional usable area allowance
        usable_roof_area = (
            remaining_roof_area
            * usable_percentage
            / 100
        )

        result = {
            "roof_pixels": roof_pixels,

            "meters_per_pixel": meters_per_pixel,

            "total_roof_area_m2": round(
                total_roof_area, 2
            ),

            "usable_percentage": usable_percentage,

            "usable_roof_area_m2": round(
                usable_roof_area, 2
            )
        }

        # Return additional information only
        # when obstacle detection is enabled.
        if obstacle_mask is not None:

            result.update({

                "obstacle_pixels": obstacle_pixels,

                "obstacle_area_m2": round(
                    obstacle_area, 2
                ),

                "remaining_roof_pixels": remaining_pixels,

                "remaining_roof_area_m2": round(
                    remaining_roof_area, 2
                ),

                "obstacle_percentage": round(
                    obstacle_pixels / roof_pixels * 100,
                    2
                )
            })

        return result