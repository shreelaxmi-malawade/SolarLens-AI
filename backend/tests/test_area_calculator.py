
import numpy as np
import pytest

from services.area_calculator import AreaCalculator


def test_roof_area_calculation():

    mask = np.ones((100, 100), dtype=bool)

    result = AreaCalculator.calculate_roof_area(
        mask,
        meters_per_pixel=0.2,
        usable_percentage=70
    )

    assert result["roof_pixels"] == 10000
    assert result["total_roof_area_m2"] == pytest.approx(400)
    assert result["usable_roof_area_m2"] == pytest.approx(280)


def test_invalid_pixel_scale():

    mask = np.ones((10, 10), dtype=bool)

    with pytest.raises(ValueError):
        AreaCalculator.calculate_roof_area(
            mask,
            meters_per_pixel=-1
        )


def test_empty_roof_mask():

    mask = np.zeros((10, 10), dtype=bool)

    with pytest.raises(ValueError):
        AreaCalculator.calculate_roof_area(
            mask,
            meters_per_pixel=0.2
        )
