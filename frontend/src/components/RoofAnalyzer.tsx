"use client";

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";

import {
  ScanLine,
  Pentagon,
  MousePointer2,
  RotateCcw,
  Undo2,
  Loader2,
  CheckCircle2,
  Ruler,
  Info,
  AlertTriangle,
} from "lucide-react";

import { analyzeRoof } from "@/lib/api";

import type {
  Point,
  SegmentationMode,
  RoofAnalysisResult,
  ObstacleRegion,
} from "@/types";


interface RoofAnalyzerProps {
  file: File;
  preview: string;
  result: RoofAnalysisResult | null;
  onResult: (
    result: RoofAnalysisResult | null
  ) => void;
}


export default function RoofAnalyzer({
  file,
  preview,
  result,
  onResult,
}: RoofAnalyzerProps) {

  // Rooftop segmentation states
  const [mode, setMode] =
    useState<SegmentationMode>("ai");

  const [points, setPoints] =
    useState<Point[]>([]);

  const [dimensions, setDimensions] =
    useState({
      width: 0,
      height: 0,
    });

  const [metersPerPixel, setMetersPerPixel] =
    useState("0.2");

  const [usablePercentage, setUsablePercentage] =
    useState("70");

  // Automatic obstacle detection
  const [detectObstacles, setDetectObstacles] =
    useState(false);

  const [contrastThreshold, setContrastThreshold] =
    useState(22);

  // Manual obstacle selection
  const [manualObstacles, setManualObstacles] =
    useState<ObstacleRegion[]>([]);

  const [drawingObstacles, setDrawingObstacles] =
    useState(false);

  const [firstCorner, setFirstCorner] =
    useState<Point | null>(null);

  const [reviewCandidates, setReviewCandidates] =
    useState<ObstacleRegion[]>([]);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const requestRef =
    useRef<AbortController | null>(null);

  const selectionRef =
    useRef<HTMLDivElement | null>(null);


  // Cancel unfinished requests
  useEffect(() => {
    return () =>
      requestRef.current?.abort();
  }, []);


  function clearResult() {
    onResult(null);
    setError("");
  }


  function resetManualSelection() {

    setManualObstacles([]);
    setDrawingObstacles(false);
    setFirstCorner(null);
    setReviewCandidates([]);

  }


  function startManualSelection() {

    if (result) {

      setReviewCandidates(
        result.obstacle_detection
          ?.automatic_candidate_regions
        ??
        (
          result.obstacle_detection?.enabled
            ? result.obstacle_detection.candidate_regions
            : []
        )
      );

    }

    setDrawingObstacles(true);

    setFirstCorner(null);

    selectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });

  }


  function undoManualObstacle() {

    if (firstCorner) {

      setFirstCorner(null);

      return;

    }

    setManualObstacles(
      previous => previous.slice(0, -1)
    );

    clearResult();

  }


  function clearManualObstacles() {

    setManualObstacles([]);

    setFirstCorner(null);

    clearResult();

  }


  // Convert displayed coordinates to original image coordinates
  function handleImageClick(
    event: MouseEvent<HTMLImageElement>
  ) {

    if (loading) return;

    const image = event.currentTarget;

    if (
      !image.naturalWidth ||
      !image.naturalHeight
    ) {
      return;
    }

    const rect =
      image.getBoundingClientRect();

    const x = Math.max(
      0,
      Math.min(
        image.naturalWidth - 1,
        Math.floor(
          (event.clientX - rect.left) *
          image.naturalWidth /
          rect.width
        )
      )
    );

    const y = Math.max(
      0,
      Math.min(
        image.naturalHeight - 1,
        Math.floor(
          (event.clientY - rect.top) *
          image.naturalHeight /
          rect.height
        )
      )
    );

    const point = { x, y };

    // Manual obstacle selection
    if (drawingObstacles) {

      // First click
      if (!firstCorner) {

        setFirstCorner(point);

        clearResult();

        return;

      }

      // Second click
      const width =
        Math.max(x, firstCorner.x) -
        Math.min(x, firstCorner.x) + 1;

      const height =
        Math.max(y, firstCorner.y) -
        Math.min(y, firstCorner.y) + 1;

      if (width < 2 || height < 2) {

        setError(
          "Select two distinct corners to form a rectangle."
        );

        return;

      }

      if (manualObstacles.length >= 100) {

        setError(
          "At most 100 manual obstacle regions are allowed."
        );

        return;

      }

      const newObstacle: ObstacleRegion = {

        x: Math.min(x, firstCorner.x),

        y: Math.min(y, firstCorner.y),

        width,

        height,

      };

      setManualObstacles(previous => [
        ...previous,
        newObstacle,
      ]);

      setFirstCorner(null);

      clearResult();

      return;

    }

    // Changing the roof selection invalidates manual obstacles
    resetManualSelection();

    if (mode === "ai") {

      setPoints([point]);

    } else {

      setPoints(previous => [
        ...previous,
        point,
      ]);

    }

    clearResult();

  }


  function changeMode(
    newMode: SegmentationMode
  ) {

    resetManualSelection();

    setMode(newMode);

    setPoints([]);

    clearResult();

  }


  function clearSelection() {

    resetManualSelection();

    setPoints([]);

    clearResult();

  }


  function selectCenter() {

    if (
      !dimensions.width ||
      !dimensions.height
    ) {
      return;
    }

    resetManualSelection();

    setPoints([
      {
        x: Math.floor(dimensions.width / 2),
        y: Math.floor(dimensions.height / 2),
      },
    ]);

    clearResult();

  }


  // Call the Flask rooftop analysis API
  async function handleAnalyze() {

    if (firstCorner) {

      setError(
        "Complete or cancel the pending obstacle rectangle first."
      );

      return;

    }

    clearResult();

    setDrawingObstacles(false);

    const scale =
      Number(metersPerPixel);

    const percentage =
      Number(usablePercentage);

    if (
      !Number.isFinite(scale) ||
      scale <= 0
    ) {

      setError(
        "Please enter a valid positive image scale."
      );

      return;

    }

    if (
      usablePercentage.trim() === "" ||
      !Number.isFinite(percentage) ||
      percentage <= 0 ||
      percentage > 100
    ) {

      setError(
        "Usable percentage must be between 0 and 100."
      );

      return;

    }

    if (
      mode === "ai" &&
      points.length !== 1
    ) {

      setError(
        "Click a point inside the rooftop."
      );

      return;

    }

    if (
      mode === "manual" &&
      points.length < 3
    ) {

      setError(
        "Select at least three rooftop corners."
      );

      return;

    }

    const controller =
      new AbortController();

    requestRef.current =
      controller;

    setLoading(true);

    try {

      const response = await analyzeRoof(
        {
          image: file,

          mode,

          points,

          metersPerPixel: scale,

          usablePercentage: percentage,

          detectObstacles,

          obstacleContrastThreshold:
            contrastThreshold,

          manualObstacles,
        },

        controller.signal
      );

      if (!controller.signal.aborted) {

        if (
          manualObstacles.length > 0 &&
          response.obstacle_detection
            ?.manual_region_count !== manualObstacles.length
        ) {

          setError(
            "The backend did not apply manual obstacles. Restart the updated Flask server."
          );

          return;

        }

        onResult(response);

        setReviewCandidates(
          response.obstacle_detection
            ?.automatic_candidate_regions
          ?? []
        );

      }

    } catch (err) {

      if (!controller.signal.aborted) {

        setError(
          err instanceof Error
            ? err.message
            : "Rooftop analysis failed."
        );

      }

    } finally {

      if (!controller.signal.aborted) {

        setLoading(false);

      }

    }

  }


  const roofSelected =
    mode === "ai"
      ? points.length === 1
      : points.length >= 3;

  const canAnalyze =
    !loading &&
    !firstCorner &&
    roofSelected;

  const markerSize = Math.max(
    4,
    dimensions.width / 150
  );

  const anyObstacleInput =
    detectObstacles ||
    manualObstacles.length > 0;

  const obstaclesEnabled =
    result?.obstacle_detection?.enabled === true;


  // Result metric cards
  const metrics = result
    ? [

        {
          label: "Total Roof Area",
          value:
            `${result.area.total_roof_area_m2.toLocaleString()} m²`,
          color: "text-slate-900",
        },

        ...(obstaclesEnabled
          ? [

              {
                label: "Potential Obstacle Area",
                value:
                  `${(result.area.obstacle_area_m2 ?? 0).toLocaleString()} m²`,
                color: "text-orange-600",
              },

              {
                label: "Remaining Roof Area",
                value:
                  `${(result.area.remaining_roof_area_m2 ?? 0).toLocaleString()} m²`,
                color: "text-slate-900",
              },

            ]
          : []),

        {
          label: "Usable Roof Area",
          value:
            `${result.area.usable_roof_area_m2.toLocaleString()} m²`,
          color: "text-emerald-700",
        },

        {
          label: "Detected Roof Pixels",
          value:
            result.area.roof_pixels.toLocaleString(),
          color: "text-slate-900",
        },

        {
          label: "Segmentation Method",
          value:
            result.segmentation_mode === "ai"
              ? "MobileSAM"
              : "Manual",
          color: "text-slate-900",
        },

      ]
    : [];


  return (

    <div className="mt-6 space-y-6">

      {/* Image and analysis controls */}
      <div className="grid gap-6 lg:grid-cols-[1.8fr_1fr]">

        {/* Interactive rooftop image */}
        <div
          ref={selectionRef}
          className="min-w-0 scroll-mt-4"
        >

          <div className="mb-3 flex items-center gap-2 text-sm font-medium text-slate-600">

            <MousePointer2 size={16} />

            {drawingObstacles
              ? firstCorner
                ? "Click the opposite corner of the obstacle"
                : "Click the first corner of an obstacle"
              : mode === "ai"
                ? "Click inside the rooftop"
                : "Click roof corners in sequence"}

          </div>

          <div className="relative mx-auto w-fit max-w-full overflow-hidden rounded-xl">

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview}
              alt="Rooftop selection image"
              onClick={handleImageClick}

              onLoad={(event) => {
                setDimensions({
                  width: event.currentTarget.naturalWidth,
                  height: event.currentTarget.naturalHeight,
                });
              }}

              draggable={false}

              className={`block h-auto max-h-[520px] w-auto max-w-full select-none ${
                loading
                  ? "cursor-wait"
                  : "cursor-crosshair"
              }`}
            />

            {dimensions.width > 0 && (

              <svg
                className="pointer-events-none absolute inset-0 h-full w-full"

                viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}

                preserveAspectRatio="none"

                aria-hidden="true"
              >

                {/* Manual rooftop polygon */}
                {mode === "manual" &&
                  points.length >= 3 && (

                    <polygon

                      points={points
                        .map(p => `${p.x},${p.y}`)
                        .join(" ")}

                      fill="rgba(16,185,129,0.20)"

                      stroke="#10b981"

                      strokeWidth={3}
                    />

                  )}

                {mode === "manual" &&
                  points.length === 2 && (

                    <polyline

                      points={points
                        .map(p => `${p.x},${p.y}`)
                        .join(" ")}

                      fill="none"

                      stroke="#10b981"

                      strokeWidth={3}
                    />

                  )}

                {/* Previously detected automatic obstacles */}
                {drawingObstacles &&
                  detectObstacles &&
                  reviewCandidates.map(
                    (region, index) => (

                      <rect
                        key={`auto-${index}`}
                        x={region.x}
                        y={region.y}
                        width={region.width}
                        height={region.height}
                        fill="rgba(249,115,22,0.22)"
                        stroke="#ea580c"
                        strokeWidth={
                          Math.max(2, markerSize / 2)
                        }
                      />

                    )
                  )}

                {/* Manual obstacle rectangles */}
                {manualObstacles.map(
                  (region, index) => (

                    <rect

                      key={`manual-${index}`}

                      x={region.x}
                      y={region.y}

                      width={region.width}
                      height={region.height}

                      fill="rgba(37,99,235,0.28)"

                      stroke="#2563eb"

                      strokeWidth={
                        Math.max(2, markerSize / 2)
                      }
                    />

                  )
                )}

                {/* First obstacle corner */}
                {firstCorner && (

                  <circle
                    cx={firstCorner.x}
                    cy={firstCorner.y}
                    r={markerSize}
                    fill="#2563eb"
                    stroke="white"
                    strokeWidth={2}
                  />

                )}

                {/* Roof points */}
                {points.map((point, index) => (

                  <g key={index}>

                    <circle
                      cx={point.x}
                      cy={point.y}
                      r={markerSize}

                      fill={
                        mode === "ai"
                          ? "#ef4444"
                          : "#10b981"
                      }

                      stroke="white"
                      strokeWidth={2}
                    />

                    {mode === "manual" && (

                      <text
                        x={point.x}
                        y={
                          point.y -
                          markerSize -
                          4
                        }

                        textAnchor="middle"
                        fontSize={markerSize * 1.8}

                        fill="white"
                        stroke="#064e3b"
                        strokeWidth={0.5}

                        fontWeight="bold"
                      >
                        {index + 1}
                      </text>

                    )}

                  </g>

                ))}

              </svg>

            )}

          </div>

          {/* Image information */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">

            <span>
              Original dimensions:{" "}
              {dimensions.width} ×{" "}
              {dimensions.height} px
            </span>

            {mode === "ai" &&
              points.length > 0 && (

                <span>
                  Selected point:
                  {" "}
                  ({points[0].x}, {points[0].y})
                </span>

              )}

            {mode === "manual" && (

              <span>
                {points.length} points selected
              </span>

            )}

          </div>

          {/* Rooftop selection controls */}
          <div className="mt-3 flex flex-wrap gap-2">

            <button
              type="button"
              disabled={loading}
              onClick={clearSelection}

              className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium disabled:opacity-50"
            >

              <RotateCcw size={14} />

              Clear Selection

            </button>

            {mode === "ai" && (

              <button
                type="button"

                disabled={
                  loading ||
                  !dimensions.width
                }

                onClick={selectCenter}

                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium disabled:opacity-50"
              >
                Select Image Center
              </button>

            )}

            {mode === "manual" && (

              <button
                type="button"

                disabled={
                  loading ||
                  points.length === 0
                }

                onClick={() => {

                  resetManualSelection();

                  setPoints(
                    previous =>
                      previous.slice(0, -1)
                  );

                  clearResult();

                }}

                className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium disabled:opacity-50"
              >

                <Undo2 size={14} />

                Undo Point

              </button>

            )}

          </div>

          {/* Manual obstacle selection controls */}
          <div className="mt-4 space-y-3 rounded-xl border border-blue-200 bg-blue-50 p-4">

            <div className="flex flex-wrap items-center justify-between gap-2">

              <p className="text-sm font-semibold text-blue-900">
                Manual Obstacle Selection
              </p>

              <span className="rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700">

                {manualObstacles.length} selected

              </span>

            </div>

            <p className="text-xs leading-relaxed text-blue-800">

              Select two opposite corners around missed rooftop equipment.
              Automatically detected candidates appear in orange and
              manual rectangles appear in blue.

            </p>

            {drawingObstacles && (

              <div className="rounded-lg border border-blue-200 bg-white p-3 text-xs font-medium text-blue-800">

                {firstCorner
                  ? "First corner selected. Click the opposite corner."
                  : "Click the first corner of the next obstacle."}

              </div>

            )}

            <div className="flex flex-wrap gap-2">

              <button
                type="button"

                disabled={
                  loading ||
                  !roofSelected ||
                  !dimensions.width
                }

                onClick={() => {

                  if (drawingObstacles) {

                    setDrawingObstacles(false);

                    setFirstCorner(null);

                  } else {

                    startManualSelection();

                  }

                }}

                className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >

                {drawingObstacles
                  ? "Finish Selection"
                  : "Add Manual Obstacles"}

              </button>

              <button

                type="button"

                disabled={
                  loading ||
                  (
                    !manualObstacles.length &&
                    !firstCorner
                  )
                }

                onClick={undoManualObstacle}

                className="flex items-center gap-2 rounded-lg border border-blue-300 bg-white px-3 py-2 text-xs font-medium text-blue-800 disabled:opacity-50"
              >

                <Undo2 size={14} />

                Undo Manual

              </button>

              <button

                type="button"

                disabled={
                  loading ||
                  (
                    !manualObstacles.length &&
                    !firstCorner
                  )
                }

                onClick={clearManualObstacles}

                className="rounded-lg border border-blue-300 bg-white px-3 py-2 text-xs font-medium text-blue-800 disabled:opacity-50"
              >

                Clear Manual

              </button>

            </div>

            {manualObstacles.length > 0 && !result && (

              <p className="text-xs font-medium text-blue-800">

                Re-analyze the rooftop to apply your manual selections.

              </p>

            )}

          </div>

        </div>


        {/* Analysis settings */}
        <div className="space-y-5 rounded-xl border border-slate-200 bg-slate-50 p-5">

          <h4 className="font-semibold">
            Analysis Settings
          </h4>

          {/* Segmentation method */}
          <div>

            <p className="mb-2 text-sm font-medium">
              Segmentation Method
            </p>

            <div className="grid grid-cols-2 gap-2">

              <button

                type="button"

                disabled={loading}

                onClick={() => changeMode("ai")}

                className={`flex flex-col items-center gap-2 rounded-xl border p-4 text-sm font-medium ${
                  mode === "ai"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 bg-white"
                }`}
              >

                <ScanLine size={24} />

                AI Mode

              </button>

              <button

                type="button"

                disabled={loading}

                onClick={() => changeMode("manual")}

                className={`flex flex-col items-center gap-2 rounded-xl border p-4 text-sm font-medium ${
                  mode === "manual"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 bg-white"
                }`}
              >

                <Pentagon size={24} />

                Manual

              </button>

            </div>

            <p className="mt-2 text-xs leading-relaxed text-slate-500">

              {mode === "ai"
                ? "MobileSAM identifies the roof boundary using your selected point."
                : "Select rooftop corners in clockwise or counterclockwise order."}

            </p>

          </div>


          {/* Image scale */}
          <div>

            <label
              htmlFor="image-scale"
              className="flex items-center gap-2 text-sm font-medium"
            >

              <Ruler size={16} />

              Image Scale (m/pixel)

            </label>

            <input

              id="image-scale"

              type="number"

              min="0.001"

              step="0.001"

              disabled={loading}

              value={metersPerPixel}

              onChange={(event) => {

                setMetersPerPixel(
                  event.target.value
                );

                clearResult();

              }}

              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-600"
            />

            <p className="mt-2 text-xs text-slate-500">

              Default 0.2 is a demonstration assumption.
              Use a calibrated scale for real measurements.

            </p>

          </div>


          {/* Usable roof percentage */}
          <div>

            <div className="flex items-center justify-between">

              <label
                htmlFor="usable-roof"
                className="text-sm font-medium"
              >

                {anyObstacleInput
                  ? "Remaining Area Utilization"
                  : "Usable Roof Area"}

              </label>

              <span className="font-semibold text-emerald-700">

                {usablePercentage}%

              </span>

            </div>

            <input

              id="usable-roof"

              type="range"

              min="10"

              max="100"

              step="5"

              disabled={loading}

              value={usablePercentage}

              onChange={(event) => {

                setUsablePercentage(
                  event.target.value
                );

                clearResult();

              }}

              className="mt-3 w-full accent-emerald-600"
            />

            <div className="flex justify-between text-xs text-slate-500">

              <span>10%</span>

              <span>100%</span>

            </div>

            <p className="mt-2 text-xs text-slate-500">

              {anyObstacleInput
                ? "Additional allowance for spacing, access and constraints after subtracting potential obstacles."
                : "Estimated allowance for equipment, spacing and other rooftop constraints."}

            </p>

          </div>


          {/* Automatic obstacle detection */}
          <div className="space-y-4 border-t border-slate-200 pt-5">

            <label className="flex cursor-pointer items-center justify-between gap-3">

              <div>

                <p className="text-sm font-semibold">

                  Automatic Obstacle Detection

                </p>

                <p className="mt-1 text-xs text-slate-500">

                  OpenCV-based candidate detection

                </p>

              </div>

              <input

                type="checkbox"

                checked={detectObstacles}

                disabled={loading}

                onChange={(event) => {

                  setDetectObstacles(
                    event.target.checked
                  );

                  setReviewCandidates([]);

                  clearResult();

                }}

                className="h-5 w-5 accent-emerald-600"
              />

            </label>

            {detectObstacles && (

              <>

                <div>

                  <div className="flex items-center justify-between">

                    <label
                      htmlFor="obstacle-threshold"
                      className="text-sm font-medium"
                    >

                      Contrast Threshold

                    </label>

                    <span className="font-semibold text-emerald-700">

                      {contrastThreshold}

                    </span>

                  </div>

                  <input

                    id="obstacle-threshold"

                    type="range"

                    min="10"

                    max="40"

                    step="1"

                    disabled={loading}

                    value={contrastThreshold}

                    onChange={(event) => {

                      setContrastThreshold(
                        Number(event.target.value)
                      );

                      setReviewCandidates([]);

                      clearResult();

                    }}

                    className="mt-3 w-full accent-emerald-600"
                  />

                  <div className="flex justify-between text-xs text-slate-500">

                    <span>More sensitive</span>

                    <span>Conservative</span>

                  </div>

                </div>

                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">

                  <Info
                    size={16}
                    className="shrink-0"
                  />

                  <p>

                    Potential equipment and obstructions
                    are detected using image contrast.
                    Use manual selection to mark missed
                    obstacles.

                  </p>

                </div>

              </>

            )}

          </div>


          {/* Current obstacle mode */}
          <div className="rounded-lg border border-slate-200 bg-white p-3">

            <p className="text-xs text-slate-500">

              Obstacle Analysis Mode

            </p>

            <p className="mt-1 text-sm font-semibold text-slate-800">

              {detectObstacles && manualObstacles.length > 0
                ? "Hybrid (Automatic + Manual)"
                : detectObstacles
                  ? "Automatic"
                  : manualObstacles.length > 0
                    ? "Manual"
                    : "Disabled"}

            </p>

          </div>


          {/* Analyze button */}
          <button

            type="button"

            disabled={!canAnalyze}

            onClick={handleAnalyze}

            className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
          >

            {loading ? (

              <>

                <Loader2
                  size={20}
                  className="animate-spin"
                />

                Analyzing Rooftop...

              </>

            ) : (

              <>

                <ScanLine size={20} />

                Analyze Rooftop

              </>

            )}

          </button>

          {loading && (

            <p className="text-center text-xs text-slate-500">

              Please wait while the backend processes
              your image.

            </p>

          )}

        </div>

      </div>


      {/* Error message */}
      {error && (

        <div

          role="alert"

          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >

          {error}

        </div>

      )}


      {/* Analysis results */}
      {result && (

        <section className="space-y-5 rounded-xl border border-emerald-200 bg-emerald-50/30 p-5">

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div className="flex items-center gap-2">

              <CheckCircle2
                className="text-emerald-600"
                size={24}
              />

              <h4 className="text-lg font-semibold">

                Rooftop Analysis Complete

              </h4>

            </div>

            <button

              type="button"

              disabled={loading}

              onClick={startManualSelection}

              className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700"
            >

              Add Missed Obstacles

            </button>

            {obstaclesEnabled && (

              <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-medium text-orange-700">

                {result.obstacle_detection?.candidate_count}

                {" "}candidate regions

              </span>

            )}

          </div>


          {/* Original image and final overlay */}
          <div className="grid items-start gap-4 md:grid-cols-2">

            <div>

              <p className="mb-2 text-sm font-medium">
                Original Image
              </p>

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview}
                alt="Original rooftop"
                className="w-full rounded-lg"
              />

            </div>

            <div>

              <p className="mb-2 text-sm font-medium">

                {obstaclesEnabled
                  ? "Roof and Obstacle Candidates"
                  : "Segmentation Result"}

              </p>

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={result.overlay_image}
                alt="Rooftop analysis visualization"
                className="w-full rounded-lg"
              />

              {/* Overlay legend */}
              <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-600">

                <div className="flex items-center gap-2">

                  <span className="h-3 w-3 rounded-sm bg-emerald-500" />

                  Detected rooftop

                </div>

                {obstaclesEnabled &&
                  (
                    result.obstacle_detection
                      ?.automatic_enabled ?? true
                  ) && (

                    <div className="flex items-center gap-2">

                      <span className="h-3 w-3 rounded-sm bg-orange-500" />

                      Automatic candidates

                    </div>

                  )}

                {(result.obstacle_detection
                  ?.manual_region_count ?? 0) > 0 && (

                    <div className="flex items-center gap-2">

                      <span className="h-3 w-3 rounded-sm bg-blue-600" />

                      Manual obstacles

                    </div>

                  )}

              </div>

            </div>

          </div>


          {/* Area metrics */}
          <div className={`grid gap-3 sm:grid-cols-2 ${
            obstaclesEnabled
              ? "xl:grid-cols-3"
              : "xl:grid-cols-4"
          }`}>

            {metrics.map((metric) => (

              <div

                key={metric.label}

                className="rounded-xl border border-slate-200 bg-white p-4"
              >

                <p className="text-xs text-slate-500">

                  {metric.label}

                </p>

                <p className={`mt-2 text-xl font-bold ${metric.color}`}>

                  {metric.value}

                </p>

              </div>

            ))}

          </div>


          {/* Obstacle coverage */}
          {obstaclesEnabled && (

            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">

              <div className="grid gap-3 sm:grid-cols-3">

                <div className="rounded-lg bg-orange-50 p-3">

                  <p className="text-xs text-orange-700">

                    Automatic Candidates

                  </p>

                  <p className="mt-1 text-xl font-bold text-orange-700">

                    {result.obstacle_detection
                      ?.automatic_candidate_count
                      ?? result.obstacle_detection
                        ?.candidate_count
                      ?? 0}

                  </p>

                </div>

                <div className="rounded-lg bg-blue-50 p-3">

                  <p className="text-xs text-blue-700">

                    Manual Regions

                  </p>

                  <p className="mt-1 text-xl font-bold text-blue-700">

                    {result.obstacle_detection
                      ?.manual_region_count ?? 0}

                  </p>

                </div>

                <div className="rounded-lg bg-emerald-50 p-3">

                  <p className="text-xs text-emerald-700">

                    Total Obstacle Regions

                  </p>

                  <p className="mt-1 text-xl font-bold text-emerald-700">

                    {result.obstacle_detection
                      ?.candidate_count ?? 0}

                  </p>

                </div>

              </div>

              <div className="flex items-center justify-between gap-3">

                <h5 className="font-semibold">

                  Potential Obstacle Coverage

                </h5>

                <span className="font-semibold text-orange-600">

                  {result.area.obstacle_percentage ?? 0}%

                </span>

              </div>

              <div className="flex h-4 overflow-hidden rounded-full bg-slate-200">

                <div

                  className="bg-orange-500"

                  style={{
                    width: `${Math.min(
                      100,
                      result.area.obstacle_percentage ?? 0
                    )}%`,
                  }}
                />

                <div className="flex-1 bg-emerald-500" />

              </div>

              <div className="flex justify-between text-xs text-slate-500">

                <span>
                  Combined obstacle area
                </span>

                <span>
                  Remaining rooftop area
                </span>

              </div>

              {result.obstacle_detection
                ?.contrast_threshold != null && (

                  <p className="text-xs text-slate-500">

                    Contrast threshold used:{" "}

                    {result.obstacle_detection.contrast_threshold}

                  </p>

                )}

              <p className="text-xs text-slate-500">

                Coverage uses the union of automatic and
                manual masks. Overlapping regions are not
                counted twice.

              </p>

            </div>

          )}


          {/* Assumptions */}
          <div className="flex items-start gap-2 rounded-lg bg-white p-3 text-xs leading-relaxed text-slate-600">

            <Info
              size={17}
              className="shrink-0 text-emerald-600"
            />

            <p>

              Estimated using an image scale of{" "}

              {result.area.meters_per_pixel} m/pixel

              and a utilization percentage of{" "}

              {result.area.usable_percentage}%.

              {obstaclesEnabled
                ? " The utilization percentage is applied after excluding candidate obstacle footprints."
                : " Rooftop obstacles have not been individually excluded."}

            </p>

          </div>


          {/* Obstacle review warning */}
          {obstaclesEnabled && (

            <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">

              <AlertTriangle
                size={20}
                className="shrink-0"
              />

              <div>

                <p className="font-semibold">

                  Review Candidate Obstacles

                </p>

                <p className="mt-1 text-xs leading-relaxed">

                  Automatic candidates and manually selected
                  rectangles are approximate footprints,
                  not verified equipment boundaries.

                  Some structures may be missed or
                  incorrectly identified.

                  Review the overlay, add or undo manual
                  regions, or adjust automatic detection
                  before re-analyzing.

                </p>

              </div>

            </div>

          )}

        </section>

      )}

    </div>

  );

}