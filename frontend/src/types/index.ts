export interface Point {
  x: number;
  y: number;
}

export type SegmentationMode = "ai" | "manual";

export interface ObstacleRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ObstacleDetectionResult {
  enabled: boolean;

  candidate_count: number;
  candidate_regions: ObstacleRegion[];

  automatic_enabled?: boolean;

  automatic_candidate_count?: number;
  automatic_candidate_regions?: ObstacleRegion[];

  manual_region_count?: number;
  manual_regions?: ObstacleRegion[];

  contrast_threshold: number | null;

  method: string | null;

  review_required: boolean;
}

export interface RoofArea {
  meters_per_pixel: number;
  roof_pixels: number;
  total_roof_area_m2: number;
  usable_percentage: number;
  usable_roof_area_m2: number;

  obstacle_pixels?: number;
  obstacle_area_m2?: number;

  remaining_roof_pixels?: number;
  remaining_roof_area_m2?: number;

  obstacle_percentage?: number;
}

export interface RoofAnalysisResult {
  success: boolean;

  segmentation_mode: SegmentationMode;

  mask_quality_score: number | null;

  image_width: number;
  image_height: number;

  area: RoofArea;

  overlay_image: string;

  obstacle_detection?: ObstacleDetectionResult;
}

export interface RoofAnalysisRequest {
  image: File;

  mode: SegmentationMode;

  points: Point[];

  metersPerPixel: number;
  usablePercentage: number;

  detectObstacles?: boolean;

  obstacleContrastThreshold?: number;

  manualObstacles?: ObstacleRegion[];
}

export interface BillFields {
  consumption_kwh: number | null;

  bill_amount: number | null;

  peak_demand_kw: number | null;

  billing_period: string | null;
}

export interface BillAnalysisResult {
  success: boolean;

  filename: string;

  page_count: number;

  extraction_methods: string[];

  extracted_text: string;

  fields: BillFields;

  warnings: string[];

  review_required: boolean;
}

export interface ReviewedBill {
  consumption_kwh: number;

  bill_amount: number | null;

  peak_demand_kw: number | null;

  billing_period: string | null;

  billing_periods_per_year: number;
}

export interface SolarAssessmentRequest {
  usable_roof_area_m2: number;

  consumption_kwh: number;

  panel_wattage: number;

  panel_area_m2: number;

  annual_yield: number;

  billing_periods_per_year: number;
}

export interface MaximumSolarSystem {
  panel_count: number;

  capacity_kw_dc: number;

  annual_generation_kwh: number;

  generation_demand_ratio_pct: number;

  annual_surplus_kwh: number;

  annual_shortfall_kwh: number;
}

export interface DemandMatchedSystem {
  target_capacity_kw_dc: number;

  target_panel_count: number;

  required_roof_area_m2: number;

  fits_on_roof: boolean;

  suggested_panel_count: number;

  suggested_capacity_kw_dc: number;

  suggested_generation_kwh: number;
}

export interface SolarAssumptions {
  usable_roof_area_m2: number;

  consumption_kwh: number;

  panel_wattage: number;

  panel_area_m2: number;

  annual_yield_kwh_per_kw: number;

  billing_periods_per_year: number;
}

export interface SolarAssessmentResult {
  annual_demand_kwh: number;

  maximum_system: MaximumSolarSystem;

  demand_matched_system: DemandMatchedSystem;

  status:
    | "insufficient_roof_area"
    | "annual_demand_match_possible"
    | "partial_annual_demand_match";

  assumptions: SolarAssumptions;

  warnings: string[];
}

export interface SolarAssessmentResponse {
  success: boolean;

  assessment: SolarAssessmentResult;
}