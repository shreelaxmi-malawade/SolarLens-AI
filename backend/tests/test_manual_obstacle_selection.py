import unittest

import numpy as np

from services.obstacle_detector import ObstacleDetector


def rectangle(x, y, width, height):

    return {
        "x": x,
        "y": y,
        "width": width,
        "height": height
    }


class TestManualObstacleSelection(unittest.TestCase):

    def setUp(self):

        self.roof = np.zeros(
            (100, 100),
            dtype=bool
        )

        self.roof[
            10:90,
            10:90
        ] = True


    def test_single_rectangle(self):

        mask, regions = (
            ObstacleDetector.manual_obstacle_mask(
                self.roof,
                [
                    rectangle(
                        20, 20, 10, 15
                    )
                ]
            )
        )

        self.assertEqual(
            mask.sum(),
            150
        )

        self.assertEqual(
            len(regions),
            1
        )


    def test_overlapping_rectangles_count_once(self):

        mask, _ = (
            ObstacleDetector.manual_obstacle_mask(
                self.roof,
                [
                    rectangle(
                        20, 20, 10, 10
                    ),
                    rectangle(
                        25, 25, 10, 10
                    )
                ]
            )
        )

        # 100 + 100 - 25 overlapping pixels
        self.assertEqual(
            mask.sum(),
            175
        )


    def test_partial_rectangle_clips_to_roof(self):

        mask, _ = (
            ObstacleDetector.manual_obstacle_mask(
                self.roof,
                [
                    rectangle(
                        5, 5, 10, 10
                    )
                ]
            )
        )

        self.assertEqual(
            mask.sum(),
            25
        )

        self.assertFalse(
            np.any(
                mask & ~self.roof
            )
        )


    def test_wholly_outside_roof_rejected(self):

        with self.assertRaises(ValueError):

            ObstacleDetector.manual_obstacle_mask(
                self.roof,
                [
                    rectangle(
                        0, 0, 5, 5
                    )
                ]
            )


    def test_invalid_rectangles_rejected(self):

        invalid_rectangles = (

            rectangle(
                -1, 20, 5, 5
            ),

            rectangle(
                99, 20, 5, 5
            ),

            rectangle(
                20, 20, 0, 5
            ),

            rectangle(
                20.5, 20, 5, 5
            ),

            rectangle(
                True, 20, 5, 5
            ),

        )

        for region in invalid_rectangles:

            with self.subTest(region=region):

                with self.assertRaises(ValueError):

                    ObstacleDetector.manual_obstacle_mask(
                        self.roof,
                        [region]
                    )


    def test_empty_manual_selection(self):

        mask, regions = (
            ObstacleDetector.manual_obstacle_mask(
                self.roof,
                []
            )
        )

        self.assertFalse(
            np.any(mask)
        )

        self.assertEqual(
            regions,
            []
        )


    def test_hybrid_union_counts_overlap_once(self):

        manual, _ = (
            ObstacleDetector.manual_obstacle_mask(
                self.roof,
                [
                    rectangle(
                        25, 25, 10, 10
                    )
                ]
            )
        )

        automatic = np.zeros_like(
            self.roof
        )

        automatic[
            20:30,
            20:30
        ] = True

        combined = np.logical_or(
            automatic,
            manual
        )

        self.assertEqual(
            combined.sum(),
            175
        )


    def test_invalid_collection_rejected(self):

        invalid_collections = (

            None,

            {},

            [
                rectangle(
                    20, 20, 5, 5
                )
            ] * 101,

        )

        for regions in invalid_collections:

            with self.subTest(regions=regions):

                with self.assertRaises(ValueError):

                    ObstacleDetector.manual_obstacle_mask(
                        self.roof,
                        regions
                    )


if __name__ == "__main__":

    unittest.main()