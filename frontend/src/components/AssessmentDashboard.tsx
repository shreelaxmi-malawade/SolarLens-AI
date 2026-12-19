"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Sun,
  Zap,
  ScanLine,
  Calculator,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ArrowLeft,
  RotateCcw,
  Info,
  Download,
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

import {
  generateSolarAssessment,
} from "@/lib/api";

import type {
  RoofAnalysisResult,
  ReviewedBill,
  SolarAssessmentResult,
} from "@/types";


interface AssessmentDashboardProps {
  roof: RoofAnalysisResult;
  bill: ReviewedBill;
  onBack: () => void;
  onStartOver: () => void;
}


function formatNumber(value: number) {
  return value.toLocaleString("en-US", {
    maximumFractionDigits: 2,
  });
}


export default function AssessmentDashboard({
  roof,
  bill,
  onBack,
  onStartOver,
}: AssessmentDashboardProps) {

  const [panelWattage, setPanelWattage] =
    useState("400");

  const [panelArea, setPanelArea] =
    useState("2.5");

  const [annualYield, setAnnualYield] =
    useState("1200");

  const [assessment, setAssessment] =
    useState<SolarAssessmentResult | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const requestRef =
    useRef<AbortController | null>(null);


  useEffect(() => {
    return () => requestRef.current?.abort();
  }, []);


  function clearAssessment() {
    setAssessment(null);
    setError("");
  }


  // Request assessment from the Flask backend.
  async function handleAssessment() {

    setError("");
    setAssessment(null);

    const wattage = Number(panelWattage);

    const area = Number(panelArea);

    const solarYield = Number(annualYield);

    if (
      ![wattage, area, solarYield].every(
        (value) =>
          Number.isFinite(value) &&
          value > 0
      )
    ) {
      setError(
        "All solar system assumptions must be positive numbers."
      );
      return;
    }

    setLoading(true);

    const controller = new AbortController();

    requestRef.current = controller;

    try {

      const result = await generateSolarAssessment(
        {
          usable_roof_area_m2:
            roof.area.usable_roof_area_m2,

          consumption_kwh:
            bill.consumption_kwh,

          panel_wattage: wattage,

          panel_area_m2: area,

          annual_yield: solarYield,

          billing_periods_per_year:
            bill.billing_periods_per_year,
        },
        controller.signal
      );

      if (!controller.signal.aborted) {
        setAssessment(result);
      }

    } catch (err) {

      if (!controller.signal.aborted) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to generate solar assessment."
        );
      }

    } finally {

      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }


  // Export assessment as a JSON report.
  function downloadReport() {

    if (!assessment) return;

    const report = {
      project: "SolarLens AI",
      report_type: "Preliminary Solar Assessment",
      generated_at: new Date().toISOString(),

      rooftop: {
        segmentation_mode: roof.segmentation_mode,
        area: roof.area,
        obstacle_detection: roof.obstacle_detection,

      },

      reviewed_bill: bill,

      assessment,
    };

    const blob = new Blob(
      [JSON.stringify(report, null, 2)],
      {
        type: "application/json",
      }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
      "SolarLens_AI_Assessment.json";

    document.body.appendChild(link);

    link.click();

    link.remove();

    window.setTimeout(
      () => URL.revokeObjectURL(url),
      1000
    );
  }


  const maximum = assessment?.maximum_system;

  const matched = assessment?.demand_matched_system;


  const roofUtilization = assessment && matched &&
    roof.area.usable_roof_area_m2 > 0
    ? (
        matched.required_roof_area_m2 /
        roof.area.usable_roof_area_m2
      ) * 100
    : null;


  const chartData = assessment
    ? [
        {
          name: "Building Demand",
          energy: assessment.annual_demand_kwh,
          color: "#94a3b8",
        },
        {
          name: "Maximum Solar",
          energy:
            assessment.maximum_system.annual_generation_kwh,
          color: "#047857",
        },
        {
          name: "Demand-based Solar",
          energy:
            assessment.demand_matched_system.suggested_generation_kwh,
          color: "#6ee7b7",
        },
      ]
    : [];


  const statusTitle =
    assessment?.status ===
    "annual_demand_match_possible"
      ? "Annual Demand Match Possible"
      : assessment?.status ===
        "partial_annual_demand_match"
        ? "Partial Annual Demand Match"
        : "Insufficient Estimated Roof Area";


  const statusDescription =
    assessment?.status ===
    "annual_demand_match_possible"
      ? "The estimated rooftop capacity can accommodate a system sized to match annual electricity consumption."
      : assessment?.status ===
        "partial_annual_demand_match"
        ? "The available rooftop could support a partial annual energy match under the configured assumptions."
        : "The estimated usable roof area is insufficient to accommodate a solar panel using the current assumptions.";


  return (

    <div className="space-y-6">

      {/* Dashboard heading */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>
            <h3 className="text-2xl font-bold">
              Solar Feasibility Assessment
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Preliminary rooftop solar sizing based
              on AI-assisted imagery analysis and
              reviewed electricity bill data.
            </p>
          </div>

          {assessment && (
            <button
              type="button"
              onClick={downloadReport}
              className="flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 hover:bg-emerald-100"
            >
              <Download size={18} />
              Export JSON
            </button>
          )}

        </div>

      </section>


      {/* Input summary */}
      <section className="grid gap-5 md:grid-cols-2">

        <div className="rounded-2xl border border-slate-200 bg-white p-5">

          <div className="mb-4 flex items-center gap-2">
            <ScanLine
              className="text-emerald-700"
              size={22}
            />

            <h4 className="font-semibold">
              Rooftop Analysis
            </h4>
          </div>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={roof.overlay_image}
            alt="Analyzed rooftop segmentation"
            className="mb-4 h-48 w-full rounded-lg object-contain bg-slate-50"
          />

          <div className="space-y-3 text-sm">

            <div className="flex justify-between gap-3">
              <span className="text-slate-500">
                Total roof area
              </span>

              <strong>
                {formatNumber(
                  roof.area.total_roof_area_m2
                )} m²
              </strong>
            </div>

            {roof.obstacle_detection?.enabled && (

  <>

    <div className="flex justify-between gap-3">

      <span className="text-slate-500">
        Obstacle candidate regions
      </span>

      <strong>
        {roof.obstacle_detection.candidate_count}
      </strong>

    </div>

    <div className="flex justify-between gap-3">

      <span className="text-slate-500">
        Potential obstacle area
      </span>

      <strong className="text-orange-600">
        {formatNumber(
          roof.area.obstacle_area_m2 ?? 0
        )} m²
      </strong>

    </div>

    <div className="flex justify-between gap-3">

      <span className="text-slate-500">
        Remaining rooftop area
      </span>

      <strong>
        {formatNumber(
          roof.area.remaining_roof_area_m2 ?? 0
        )} m²
      </strong>

    </div>

  </>

)}

            <div className="flex justify-between gap-3">
              <span className="text-slate-500">
                Usable roof area
              </span>

              <strong className="text-emerald-700">
                {formatNumber(
                  roof.area.usable_roof_area_m2
                )} m²
              </strong>
            </div>

            <div className="flex justify-between gap-3">
              <span className="text-slate-500">
                Segmentation method
              </span>

              <strong>
                {roof.segmentation_mode === "ai"
                  ? "MobileSAM"
                  : "Manual"}
              </strong>
            </div>

          </div>

        </div>


        <div className="rounded-2xl border border-slate-200 bg-white p-5">

          <div className="mb-4 flex items-center gap-2">
            <Zap
              className="text-emerald-700"
              size={22}
            />

            <h4 className="font-semibold">
              Electricity Demand
            </h4>
          </div>

          <div className="mb-5 rounded-xl bg-emerald-50 p-5">

            <p className="text-sm text-emerald-800">
              Estimated Annual Consumption
            </p>

            <p className="mt-2 text-3xl font-bold text-emerald-800">
              {formatNumber(
                bill.consumption_kwh *
                bill.billing_periods_per_year
              )} kWh
            </p>

          </div>

          <div className="space-y-4 text-sm">

            <div className="flex justify-between gap-3">

              <span className="text-slate-500">
                Billing period consumption
              </span>

              <strong>
                {formatNumber(
                  bill.consumption_kwh
                )} kWh
              </strong>

            </div>

            <div className="flex justify-between gap-3">

              <span className="text-slate-500">
                Total bill amount
              </span>

              <strong>
                {bill.bill_amount !== null
                  ? `$${formatNumber(bill.bill_amount)}`
                  : "Not available"}
              </strong>

            </div>

            <div className="flex justify-between gap-3">

              <span className="text-slate-500">
                Peak demand
              </span>

              <strong>
                {bill.peak_demand_kw !== null
                  ? `${formatNumber(bill.peak_demand_kw)} kW`
                  : "Not available"}
              </strong>

            </div>

            <div className="flex justify-between gap-3">

              <span className="text-slate-500">
                Billing period
              </span>

              <strong>
                {bill.billing_period || "Not available"}
              </strong>

            </div>

          </div>

        </div>

      </section>


      {/* Solar system assumptions */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">

        <h4 className="text-lg font-semibold">
          Solar System Assumptions
        </h4>

        <p className="mt-1 text-sm text-slate-500">
          Configure the assumptions used for this
          preliminary sizing analysis.
        </p>

        <div className="mt-5 grid gap-5 md:grid-cols-3">

          <div>

            <label
              htmlFor="panel-wattage"
              className="text-sm font-medium"
            >
              Panel Rating (W)
            </label>

            <input
              id="panel-wattage"
              type="number"
              min="1"
              step="any"
              value={panelWattage}
              disabled={loading}
              onChange={(event) => {
                setPanelWattage(event.target.value);
                clearAssessment();
              }}
              className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-emerald-600"
            />

            <p className="mt-2 text-xs text-slate-500">
              Rated DC power of one solar panel.
            </p>

          </div>

          <div>

            <label
              htmlFor="panel-area"
              className="text-sm font-medium"
            >
              Allocated Panel Area (m²)
            </label>

            <input
              id="panel-area"
              type="number"
              min="0.01"
              step="any"
              value={panelArea}
              disabled={loading}
              onChange={(event) => {
                setPanelArea(event.target.value);
                clearAssessment();
              }}
              className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-emerald-600"
            />

            <p className="mt-2 text-xs text-slate-500">
              Estimated area per panel including spacing.
            </p>

          </div>

          <div>

            <label
              htmlFor="solar-yield"
              className="text-sm font-medium"
            >
              Annual Yield (kWh/kW)
            </label>

            <input
              id="solar-yield"
              type="number"
              min="1"
              step="any"
              value={annualYield}
              disabled={loading}
              onChange={(event) => {
                setAnnualYield(event.target.value);
                clearAssessment();
              }}
              className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-emerald-600"
            />

            <p className="mt-2 text-xs text-slate-500">
              Assumed annual energy per installed kW.
            </p>

          </div>

        </div>

        <div className="mt-5 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">

          <Info size={17} className="shrink-0" />

          <p>
            The default values are illustrative assumptions,
            not verified equipment specifications or
            location-specific solar production estimates.
          </p>

        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleAssessment}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
        >

          {loading ? (
            <>
              <Loader2
                size={20}
                className="animate-spin"
              />
              Generating Assessment...
            </>
          ) : (
            <>
              <Calculator size={20} />
              Generate Solar Assessment
            </>
          )}

        </button>

      </section>


      {/* Error state */}
      {error && (

        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>

      )}


      {/* Assessment results */}
      {assessment && maximum && matched && (

        <>

          {/* Feasibility status */}
          <section
            className={`rounded-2xl border p-5 ${
              matched.fits_on_roof
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >

            <div className="flex items-start gap-3">

              {matched.fits_on_roof ? (
                <CheckCircle2
                  size={25}
                  className="shrink-0"
                />
              ) : (
                <AlertTriangle
                  size={25}
                  className="shrink-0"
                />
              )}

              <div>
                <h4 className="text-xl font-semibold">
                  {statusTitle}
                </h4>

                <p className="mt-2 text-sm leading-relaxed">
                  {statusDescription}
                </p>
              </div>

            </div>

          </section>


          {/* Key performance indicators */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

            {[
              {
                label: "Usable Rooftop",
                value: `${formatNumber(
                  roof.area.usable_roof_area_m2
                )} m²`,
                icon: ScanLine,
              },
              {
                label: "Annual Demand",
                value: `${formatNumber(
                  assessment.annual_demand_kwh
                )} kWh`,
                icon: Zap,
              },
              {
                label: "Maximum DC Capacity",
                value: `${formatNumber(
                  maximum.capacity_kw_dc
                )} kW`,
                icon: Sun,
              },
              {
                label: "Annual Generation Potential",
                value: `${formatNumber(
                  maximum.annual_generation_kwh
                )} kWh`,
                icon: Calculator,
              },
            ].map((metric) => (

              <div
                key={metric.label}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >

                <metric.icon
                  size={23}
                  className="mb-3 text-emerald-700"
                />

                <p className="text-xs text-slate-500">
                  {metric.label}
                </p>

                <p className="mt-2 text-2xl font-bold text-emerald-950">
                  {metric.value}
                </p>

              </div>

            ))}

          </section>


          {/* Energy comparison chart */}
          <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6">

            <h4 className="text-lg font-semibold">
              Annual Energy Comparison
            </h4>

            <p className="mt-1 text-sm text-slate-500">
              Estimated solar generation compared with
              annual electricity demand.
            </p>

            <div className="mt-6 h-[300px] min-w-0">

              <ResponsiveContainer
                width="100%"
                height="100%"
              >

                <BarChart
                  data={chartData}
                  margin={{
                    top: 15,
                    right: 10,
                    left: 5,
                    bottom: 10,
                  }}
                >

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e2e8f0"
                  />

                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    width={65}
                    tick={{ fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value: number) =>
                      value >= 1000
                        ? `${value / 1000}k`
                        : String(value)
                    }
                  />

                  <Tooltip />

                  <Bar
                    dataKey="energy"
                    name="Annual Energy (kWh)"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={95}
                  >

                    {chartData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={entry.color}
                      />
                    ))}

                  </Bar>

                </BarChart>

              </ResponsiveContainer>

            </div>

            <p className="text-center text-xs text-slate-500">
              Annual energy in kWh
            </p>

            <div className="mt-5 rounded-xl bg-emerald-50 p-4">

              <p className="text-sm text-emerald-800">
                Maximum Generation-to-Demand Ratio
              </p>

              <p className="mt-1 text-3xl font-bold text-emerald-800">
                {formatNumber(
                  maximum.generation_demand_ratio_pct
                )}%
              </p>

              <p className="mt-2 text-xs leading-relaxed text-emerald-800">
                This ratio compares total annual energy.
                It does not measure hourly energy coverage,
                actual self-consumption or bill savings.
              </p>

            </div>

          </section>


          {/* System comparison */}
          <section className="grid gap-5 md:grid-cols-2">

            <div className="rounded-2xl border border-slate-200 bg-white p-6">

              <h4 className="text-lg font-semibold">
                Maximum Rooftop System
              </h4>

              <p className="mt-1 text-sm text-slate-500">
                Estimated area-constrained solar capacity
              </p>

              <p className="mt-5 text-4xl font-bold">
                {formatNumber(
                  maximum.capacity_kw_dc
                )} kW
              </p>

              <div className="mt-5 space-y-4 text-sm">

                <div className="flex justify-between gap-3 border-t border-slate-100 pt-4">

                  <span className="text-slate-500">
                    Estimated panels
                  </span>

                  <strong>
                    {formatNumber(
                      maximum.panel_count
                    )}
                  </strong>

                </div>

                <div className="flex justify-between gap-3">

                  <span className="text-slate-500">
                    Annual generation
                  </span>

                  <strong>
                    {formatNumber(
                      maximum.annual_generation_kwh
                    )} kWh
                  </strong>

                </div>

                <div className="flex justify-between gap-3">

                  <span className="text-slate-500">
                    Annual energy surplus
                  </span>

                  <strong>
                    {formatNumber(
                      maximum.annual_surplus_kwh
                    )} kWh
                  </strong>

                </div>

                <div className="flex justify-between gap-3">

                  <span className="text-slate-500">
                    Annual energy shortfall
                  </span>

                  <strong>
                    {formatNumber(
                      maximum.annual_shortfall_kwh
                    )} kWh
                  </strong>

                </div>

              </div>

            </div>


            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">

              <h4 className="text-lg font-semibold text-emerald-900">
                Demand-Based Solar System
              </h4>

              <p className="mt-1 text-sm text-emerald-700">
                Sized using annual demand and available roof area
              </p>

              <p className="mt-5 text-4xl font-bold text-emerald-800">
                {formatNumber(
                  matched.suggested_capacity_kw_dc
                )} kW
              </p>

              <div className="mt-5 space-y-4 text-sm">

                <div className="flex justify-between gap-3 border-t border-emerald-200 pt-4">

                  <span>Estimated panels</span>

                  <strong>
                    {formatNumber(
                      matched.suggested_panel_count
                    )}
                  </strong>

                </div>

                <div className="flex justify-between gap-3">

                  <span>Annual generation</span>

                  <strong>
                    {formatNumber(
                      matched.suggested_generation_kwh
                    )} kWh
                  </strong>

                </div>

                <div className="flex justify-between gap-3">

                  <span>Annual demand target</span>

                  <strong>
                    {formatNumber(
                      matched.target_capacity_kw_dc
                    )} kW
                  </strong>

                </div>

                <div className="flex justify-between gap-3">

                  <span>Required target roof area</span>

                  <strong>
                    {formatNumber(
                      matched.required_roof_area_m2
                    )} m²
                  </strong>

                </div>

                <div className="rounded-lg bg-white/80 p-3 font-medium text-emerald-800">

                  {matched.fits_on_roof
                    ? "Annual demand target fits within estimated roof area."
                    : "System size is limited by available rooftop area."}

                </div>

              </div>

            </div>

          </section>


          {/* Roof area utilization */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">

            <h4 className="text-lg font-semibold">
              Rooftop Area Utilization
            </h4>

            <p className="mt-1 text-sm text-slate-500">
              Estimated roof area required to accommodate
              the annual demand-matched target.
            </p>

            {roofUtilization !== null ? (

              <>

                <div className="mt-5 flex items-center justify-between gap-3 text-sm">

                  <span>Required proportion of usable roof</span>

                  <strong>
                    {formatNumber(roofUtilization)}%
                  </strong>

                </div>

                <div className="mt-3 h-4 overflow-hidden rounded-full bg-slate-200">

                  <div
                    className={`h-full rounded-full ${
                      roofUtilization <= 100
                        ? "bg-emerald-600"
                        : "bg-amber-500"
                    }`}
                    style={{
                      width: `${Math.min(
                        roofUtilization,
                        100
                      )}%`,
                    }}
                  />

                </div>

                <p className="mt-3 text-sm text-slate-500">

                  {formatNumber(
                    matched.required_roof_area_m2
                  )} m² required out of{" "}
                  {formatNumber(
                    roof.area.usable_roof_area_m2
                  )} m² estimated usable area.

                </p>

              </>

            ) : (

              <p className="mt-4 text-sm text-slate-500">
                Roof utilization cannot be calculated
                because no usable area is available.
              </p>

            )}

          </section>


          {/* Assessment limitations */}
          <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6">

            <div className="flex items-center gap-2">

              <AlertTriangle
                size={22}
                className="text-amber-700"
              />

              <h4 className="font-semibold text-amber-900">
                Assessment Assumptions and Limitations
              </h4>

            </div>

            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-amber-900">

              {assessment.warnings.map(
                (warning, index) => (
                  <li key={index}>
                    {warning}
                  </li>
                )
              )}

              <li>
                Annual energy surplus is not an
                estimate of electricity exported to
                the grid.
              </li>

              {roof.obstacle_detection?.enabled && (

  <li>
    Potential obstacle footprints were estimated using
    heuristic computer vision. Missed equipment, false
    detections and approximate boundaries may affect
    the estimated usable rooftop area.
  </li>

)}

            </ul>

          </section>

        </>

      )}


      {/* Navigation */}
      <div className="flex flex-wrap justify-between gap-3">

        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium hover:bg-slate-50"
        >
          <ArrowLeft size={17} />
          Back to Bill Review
        </button>

        <button
          type="button"
          onClick={onStartOver}
          className="flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-3 text-sm font-medium text-white hover:bg-emerald-800"
        >
          <RotateCcw size={17} />
          Start New Assessment
        </button>

      </div>

    </div>

  );
}