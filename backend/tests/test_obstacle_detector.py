import numpy as np
import pytest

from services.obstacle_detector import ObstacleDetector
from services.area_calculator import AreaCalculator


def create_test_rooftop():
    """Create a synthetic rooftop with a uniform surface."""

    image = np.full(
        (200, 200, 3),
        40,
        dtype=np.uint8
    )

    roof_mask = np.zeros(
        (200, 200),
        dtype=bool
    )

    roof_mask[20:180, 20:180] = True

    image[roof_mask] = [170, 170, 170]

    return image, roof_mask


def test_uniform_rooftop():

    image, roof_mask = create_test_rooftop()

    obstacle_mask, regions = (
        ObstacleDetector.detect_obstacles(
            image,
            roof_mask
        )
    )

    assert np.count_nonzero(obstacle_mask) == 0

    assert len(regions) == 0


def test_bright_and_dark_obstacles():

    image, roof_mask = create_test_rooftop()

    # Synthetic bright rooftop object
    image[55:67, 55:67] = [245, 245, 245]

    # Synthetic dark rooftop object
    image[110:122, 110:122] = [50, 50, 50]

    obstacle_mask, regions = (
        ObstacleDetector.detect_obstacles(
            image,
            roof_mask
        )
    )

    assert obstacle_mask[61, 61]

    assert obstacle_mask[116, 116]

    assert len(regions) >= 2


def test_objects_outside_roof_are_excluded():

    image, roof_mask = create_test_rooftop()

    # Bright object outside the rooftop
    image[3:15, 3:15] = [255, 255, 255]

    obstacle_mask, _ = (
        ObstacleDetector.detect_obstacles(
            image,
            roof_mask
        )
    )

    assert not np.any(
        obstacle_mask & ~roof_mask
    )

    assert not obstacle_mask[8, 8]


def test_obstacle_area_subtraction():

    roof_mask = np.zeros(
        (12, 12),
        dtype=bool
    )

    roof_mask[1:11, 1:11] = True

    obstacle_mask = np.zeros_like(
        roof_mask
    )

    # Four obstacle pixels inside the roof
    obstacle_mask[2:4, 2:4] = True

    # One outside the roof must not be counted
    obstacle_mask[0, 0] = True

    result = AreaCalculator.calculate_roof_area(
        roof_mask,
        meters_per_pixel=1.0,
        usable_percentage=70,
        obstacle_mask=obstacle_mask
    )

    assert result["roof_pixels"] == 100

    assert result["obstacle_pixels"] == 4

    assert result["total_roof_area_m2"] == 100

    assert result["obstacle_area_m2"] == 4

    assert result["remaining_roof_area_m2"] == 96

    assert result["usable_roof_area_m2"] == (
        pytest.approx(67.2)
    )


def test_invalid_mask_dimensions():

    image = np.zeros(
        (100, 100, 3),
        dtype=np.uint8
    )

    roof_mask = np.zeros(
        (50, 50),
        dtype=bool
    )

    with pytest.raises(ValueError):

        ObstacleDetector.detect_obstacles(
            image,
            roof_mask
        )


def test_disabled_obstacle_detection():

    roof_mask = np.ones(
        (10, 10),
        dtype=bool
    )

    result = AreaCalculator.calculate_roof_area(
        roof_mask,
        meters_per_pixel=1.0,
        usable_percentage=70
    )

    assert result["total_roof_area_m2"] == 100

    assert result["usable_roof_area_m2"] == 70

    assert "obstacle_pixels" not in result