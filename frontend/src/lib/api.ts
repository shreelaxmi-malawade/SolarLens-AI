import type {
  RoofAnalysisRequest,
  RoofAnalysisResult,
  BillAnalysisResult,
  SolarAssessmentRequest,
  SolarAssessmentResult,
} from "@/types";


export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://127.0.0.1:5000";


export async function checkBackendHealth(): Promise<boolean> {

  try {

    const response = await fetch(
      `${API_BASE_URL}/api/health`,
      {
        cache: "no-store",
      }
    );

    return response.ok;

  } catch {

    return false;

  }
}


export async function analyzeRoof(
  request: RoofAnalysisRequest,
  signal?: AbortSignal
): Promise<RoofAnalysisResult> {

  const formData = new FormData();

  formData.append(
    "image",
    request.image
  );

  formData.append(
    "mode",
    request.mode
  );

  formData.append(
    "meters_per_pixel",
    String(request.metersPerPixel)
  );

  formData.append(
    "usable_percentage",
    String(request.usablePercentage)
  );

  // Automatic obstacle configuration
  formData.append(
    "detect_obstacles",
    String(request.detectObstacles ?? false)
  );

  formData.append(
    "obstacle_contrast_threshold",
    String(request.obstacleContrastThreshold ?? 22)
  );

  // Manual obstacle rectangles
  formData.append(
    "manual_obstacles",
    JSON.stringify(
      request.manualObstacles ?? []
    )
  );

  // AI rooftop segmentation
  if (request.mode === "ai") {

    if (request.points.length === 0) {

      throw new Error(
        "Please select a point inside the rooftop."
      );

    }

    formData.append(
      "x",
      String(request.points[0].x)
    );

    formData.append(
      "y",
      String(request.points[0].y)
    );

  } else {

    // Manual rooftop polygon
    if (request.points.length < 3) {

      throw new Error(
        "Please select at least three polygon points."
      );

    }

    const polygon = request.points.map(
      (point) => [
        point.x,
        point.y
      ]
    );

    formData.append(
      "points",
      JSON.stringify(polygon)
    );

  }

  const response = await fetch(
    `${API_BASE_URL}/api/analyze-roof`,
    {
      method: "POST",
      body: formData,
      signal,
    }
  );

  const data = await response.json().catch(
    () => null
  );

  if (!response.ok || !data?.success) {

    throw new Error(
      data?.error ||
      `Rooftop analysis failed (${response.status}).`
    );

  }

  return data as RoofAnalysisResult;

}


export async function analyzeBill(
  file: File,
  signal?: AbortSignal
): Promise<BillAnalysisResult> {

  const formData = new FormData();

  formData.append(
    "bill",
    file
  );

  const response = await fetch(
    `${API_BASE_URL}/api/analyze-bill`,
    {
      method: "POST",
      body: formData,
      signal,
    }
  );

  const data = await response.json().catch(
    () => null
  );

  if (!response.ok || !data?.success) {

    throw new Error(
      data?.error ||
      `Bill analysis failed (${response.status}).`
    );

  }

  return data as BillAnalysisResult;

}


export async function generateSolarAssessment(
  request: SolarAssessmentRequest,
  signal?: AbortSignal
): Promise<SolarAssessmentResult> {

  const response = await fetch(
    `${API_BASE_URL}/api/solar-assessment`,
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify(request),

      signal,
    }
  );

  const data = await response.json().catch(
    () => null
  );

  if (!response.ok || !data?.success) {

    throw new Error(
      data?.error ||
      `Solar assessment failed (${response.status}).`
    );

  }

  return data.assessment as SolarAssessmentResult;

}