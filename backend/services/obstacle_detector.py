import cv2
import numpy as np


class ObstacleDetector:

    @staticmethod
    def _odd_kernel_size(value):
        """Return a valid odd morphological kernel size."""

        size = max(3, min(51, int(round(value))))

        if size % 2 == 0:
            size += 1

        return size

    @staticmethod
    def detect_obstacles(
        image,
        roof_mask,
        contrast_threshold=22
    ):
        """
        Identify potential obstacles inside a rooftop
        using multiscale morphological image processing.
        """

        # 1. Validate image and mask
        if (
            image.ndim != 3
            or image.shape[2] != 3
            or image.dtype != np.uint8
        ):
            raise ValueError(
                "An 8-bit RGB image is required."
            )

        roof_mask = np.asarray(
            roof_mask,
            dtype=bool
        )

        if image.shape[:2] != roof_mask.shape:
            raise ValueError(
                "Image and rooftop mask dimensions must match."
            )

        if not 0 < contrast_threshold <= 255:
            raise ValueError(
                "Contrast threshold must be between 1 and 255."
            )

        roof_pixels = int(
            np.count_nonzero(roof_mask)
        )

        obstacle_mask = np.zeros_like(
            roof_mask,
            dtype=bool
        )

        candidate_regions = []

        if roof_pixels == 0:
            return obstacle_mask, candidate_regions

        # 2. Find rooftop dimensions
        ys, xs = np.where(roof_mask)

        roof_width = int(xs.max() - xs.min() + 1)
        roof_height = int(ys.max() - ys.min() + 1)

        roof_size = min(
            roof_width,
            roof_height
        )

        if roof_size < 20:
            return obstacle_mask, candidate_regions

        # 3. Convert RGB image to grayscale
        gray = cv2.cvtColor(
            image,
            cv2.COLOR_RGB2GRAY
        )

        gray = cv2.medianBlur(gray, 3)

        # 4. Create multiple morphological scales
        kernel_sizes = sorted({
            ObstacleDetector._odd_kernel_size(
                roof_size * fraction
            )
            for fraction in [0.025, 0.06, 0.10]
        })

        contrast_map = np.zeros_like(gray)

        for kernel_size in kernel_sizes:

            kernel = cv2.getStructuringElement(
                cv2.MORPH_ELLIPSE,
                (kernel_size, kernel_size)
            )

            # Highlight bright structures
            top_hat = cv2.morphologyEx(
                gray,
                cv2.MORPH_TOPHAT,
                kernel
            )

            # Highlight dark structures
            black_hat = cv2.morphologyEx(
                gray,
                cv2.MORPH_BLACKHAT,
                kernel
            )

            local_contrast = cv2.max(
                top_hat,
                black_hat
            )

            contrast_map = cv2.max(
                contrast_map,
                local_contrast
            )

        # 5. Exclude rooftop boundaries
        binary_roof = (
            roof_mask.astype(np.uint8) * 255
        )

        margin = max(
            2,
            max(kernel_sizes) // 2
        )

        boundary_kernel = cv2.getStructuringElement(
            cv2.MORPH_ELLIPSE,
            (2 * margin + 1, 2 * margin + 1)
        )

        inner_roof = cv2.erode(
            binary_roof,
            boundary_kernel,
            borderType=cv2.BORDER_CONSTANT,
            borderValue=0
        )

        # 6. Threshold local contrast
        _, candidates = cv2.threshold(
            contrast_map,
            contrast_threshold,
            255,
            cv2.THRESH_BINARY
        )

        candidates = cv2.bitwise_and(
            candidates,
            inner_roof
        )

        # 7. Join nearby candidate pixels
        closing_kernel = cv2.getStructuringElement(
            cv2.MORPH_RECT,
            (5, 5)
        )

        candidates = cv2.morphologyEx(
            candidates,
            cv2.MORPH_CLOSE,
            closing_kernel
        )

        candidates = cv2.bitwise_and(
            candidates,
            inner_roof
        )

        # 8. Extract connected candidate regions
        contours, _ = cv2.findContours(
            candidates,
            cv2.RETR_EXTERNAL,
            cv2.CHAIN_APPROX_SIMPLE
        )

        min_area = max(
            20,
            roof_pixels * 0.00008
        )

        max_area = roof_pixels * 0.08

        for contour in contours:

            x, y, width, height = cv2.boundingRect(
                contour
            )

            bounding_area = width * height

            if width < 4 or height < 4:
                continue

            if not min_area <= bounding_area <= max_area:
                continue

            aspect_ratio = max(
                width / height,
                height / width
            )

            if aspect_ratio > 6.5:
                continue

            region = candidates[
                y:y + height,
                x:x + width
            ]

            pixel_density = (
                np.count_nonzero(region)
                / bounding_area
            )

            if pixel_density < 0.10:
                continue

            # Approximate obstacle footprint
            obstacle_mask[
                y:y + height,
                x:x + width
            ] = True

            candidate_regions.append({
                "x": int(x),
                "y": int(y),
                "width": int(width),
                "height": int(height)
            })

        # 9. Restrict detected obstacles to rooftop
        obstacle_mask &= roof_mask
        obstacle_mask &= inner_roof.astype(bool)

        return obstacle_mask, candidate_regions

    @staticmethod
    def manual_obstacle_mask(
        roof_mask,
        rectangles
    ):
        """
        Convert manually selected rectangles into
        a binary obstacle mask.

        Rectangles use original image coordinates.
        Overlapping rectangles are counted only once.
        Portions outside the rooftop are excluded.
        """

        roof = np.asarray(
            roof_mask,
            dtype=bool
        )

        if roof.ndim != 2:
            raise ValueError(
                "Rooftop mask must be two-dimensional."
            )

        if (
            not isinstance(rectangles, list)
            or len(rectangles) > 100
        ):
            raise ValueError(
                "Manual obstacles must be a list "
                "of at most 100 rectangles."
            )

        height, width = roof.shape

        manual_mask = np.zeros_like(
            roof,
            dtype=bool
        )

        accepted_regions = []

        for rectangle in rectangles:

            if not isinstance(rectangle, dict):
                raise ValueError(
                    "Each manual obstacle must be a rectangle."
                )

            keys = (
                "x",
                "y",
                "width",
                "height"
            )

            if any(
                type(rectangle.get(key)) is not int
                for key in keys
            ):
                raise ValueError(
                    "Manual obstacle coordinates must be integers."
                )

            x, y, w, h = (
                rectangle[key]
                for key in keys
            )

            # Validate image boundaries
            if (
                x < 0
                or y < 0
                or w <= 0
                or h <= 0
                or x + w > width
                or y + h > height
            ):
                raise ValueError(
                    "Manual obstacle rectangle is "
                    "outside the image or empty."
                )

            roof_region = roof[
                y:y + h,
                x:x + w
            ]

            # Reject objects entirely outside rooftop
            if not np.any(roof_region):
                raise ValueError(
                    "A manual obstacle lies entirely "
                    "outside the selected rooftop."
                )

            # Union with existing manually selected regions
            manual_mask[
                y:y + h,
                x:x + w
            ] |= roof_region

            accepted_regions.append({
                "x": x,
                "y": y,
                "width": w,
                "height": h
            })

        return manual_mask, accepted_regions

    @staticmethod
    def add_obstacle_overlay(
        image,
        roof_overlay,
        obstacle_mask,
        color=(255, 127, 0)
    ):
        """
        Add a colored obstacle overlay.

        Orange: automatically detected obstacles.
        Blue: manually selected obstacles.
        """

        overlay = roof_overlay.copy()

        obstacle_mask = np.asarray(
            obstacle_mask,
            dtype=bool
        )

        rgb = np.array(color)

        overlay[obstacle_mask] = (
            0.35 * image[obstacle_mask]
            + 0.65 * rgb
        ).astype(np.uint8)

        binary_mask = (
            obstacle_mask.astype(np.uint8) * 255
        )

        contours, _ = cv2.findContours(
            binary_mask,
            cv2.RETR_EXTERNAL,
            cv2.CHAIN_APPROX_SIMPLE
        )

        cv2.drawContours(
            overlay,
            contours,
            -1,
            color,
            2
        )

        return overlay