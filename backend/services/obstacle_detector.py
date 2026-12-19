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

        # 1. Validate input image and mask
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

        # Remove small pixel-level noise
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

            # Highlight bright compact structures
            top_hat = cv2.morphologyEx(
                gray,
                cv2.MORPH_TOPHAT,
                kernel
            )

            # Highlight dark compact structures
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

        # 5. Exclude rooftop boundary pixels
        # to reduce false detections from roof edges.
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

        # 6. Threshold the local contrast map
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

            x, y, width, height = (
                cv2.boundingRect(contour)
            )

            bounding_area = width * height

            if width < 4 or height < 4:
                continue

            # Remove very small or very large regions
            if not min_area <= bounding_area <= max_area:
                continue

            aspect_ratio = max(
                width / height,
                height / width
            )

            # Reject highly elongated regions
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

            # Reject sparse candidate regions
            if pixel_density < 0.10:
                continue

            # Approximate the obstacle footprint
            # using its bounding rectangle.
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

        # 9. Ensure candidates remain on the rooftop
        obstacle_mask &= roof_mask

        obstacle_mask &= inner_roof.astype(bool)

        return obstacle_mask, candidate_regions

    @staticmethod
    def add_obstacle_overlay(
        image,
        roof_overlay,
        obstacle_mask
    ):
        """
        Add an orange obstacle overlay to the existing
        green rooftop segmentation visualization.
        """

        overlay = roof_overlay.copy()

        obstacle_mask = np.asarray(
            obstacle_mask,
            dtype=bool
        )

        # RGB orange color
        orange = np.array([255, 127, 0])

        overlay[obstacle_mask] = (
            0.35 * image[obstacle_mask]
            + 0.65 * orange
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
            (255, 127, 0),
            2
        )

        return overlay