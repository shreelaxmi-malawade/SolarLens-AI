"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Sun,
  UploadCloud,
  ScanLine,
  FileText,
  ChartNoAxesCombined,
  CheckCircle2,
  X,
  ImagePlus,
} from "lucide-react";

import { checkBackendHealth } from "@/lib/api";

import RoofAnalyzer from "@/components/RoofAnalyzer";

import type { RoofAnalysisResult } from "@/types";

import BillAnalyzer from "@/components/BillAnalyzer";

import type { ReviewedBill } from "@/types";

import { ArrowRight } from "lucide-react";

import AssessmentDashboard from "@/components/AssessmentDashboard";

const steps = [
  "Upload Roof",
  "Analyze Roof",
  "Upload Bill",
  "Review Data",
  "Results",
];

const features = [
  {
    title: "AI Rooftop Analysis",
    description:
      "Identify rooftop boundaries and estimate usable area.",
    icon: ScanLine,
  },
  {
    title: "Electricity Bill Intelligence",
    description:
      "Extract electricity consumption using automated OCR.",
    icon: FileText,
  },
  {
    title: "Solar Feasibility",
    description:
      "Compare estimated solar generation and electricity demand.",
    icon: ChartNoAxesCombined,
  },
];

export default function Home() {
  const [backendOnline, setBackendOnline] =
    useState<boolean | null>(null);

  const [roofFile, setRoofFile] =
    useState<File | null>(null);

  const [preview, setPreview] =
    useState<string | null>(null);

  const [error, setError] = useState("");

  const fileInputRef =
    useRef<HTMLInputElement>(null);

  

  const [roofResult, setRoofResult] =
  useState<RoofAnalysisResult | null>(null);

  const [showBill, setShowBill] =
  useState(false);

const [billStep, setBillStep] =
  useState<3 | 4>(3);

const [reviewedBill, setReviewedBill] =
  useState<ReviewedBill | null>(null);

const [showResults, setShowResults] =
  useState(false);

  const currentStep = showResults
  ? 5
  : showBill
    ? billStep
    : roofFile
      ? 2
      : 1;

  // Check the Flask backend connection.
  useEffect(() => {
    async function checkConnection() {
      const online = await checkBackendHealth();
      setBackendOnline(online);
    }

    checkConnection();

    const interval = setInterval(
      checkConnection,
      10000
    );

    return () => clearInterval(interval);
  }, []);

  // Release the temporary image URL when replaced.
  useEffect(() => {
    return () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  function handleFileUpload(file: File | undefined) {
    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please upload a JPG or PNG image.");
      return;
    }

    if (file.size > 19 * 1024 * 1024) {
      setError("Image size must be below 19 MB.");
      return;
    }

    setError("");
    setRoofResult(null);
    setRoofFile(file);
    setPreview(URL.createObjectURL(file));
  }

  function removeImage() {
    setRoofResult(null);
    setRoofFile(null);
    setPreview(null);
    setError("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  return (
    <main className="min-h-screen bg-[#f4f7f6] font-sans text-slate-900">

      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-100 p-3">
              <Sun
                className="text-emerald-700"
                size={28}
              />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-emerald-950">
                SolarLens AI
              </h1>

              <p className="text-xs text-slate-500">
                Commercial Solar Intelligence
              </p>
            </div>
          </div>

          <div
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium ${
              backendOnline === null
                ? "bg-slate-100 text-slate-600"
                : backendOnline
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-red-50 text-red-700"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                backendOnline === null
                  ? "bg-slate-400"
                  : backendOnline
                    ? "bg-emerald-500"
                    : "bg-red-500"
              }`}
            />

            {backendOnline === null
              ? "Connecting..."
              : backendOnline
                ? "Backend Online"
                : "Backend Offline"}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-10">

        {/* Page heading */}
        <section className="mb-8">
          <h2 className="text-3xl font-bold tracking-tight">
            New Solar Assessment
          </h2>

          <p className="mt-2 text-slate-500">
            Evaluate a commercial property&apos;s preliminary
            rooftop solar potential.
          </p>
        </section>

        {/* Workflow progress */}
        <section className="mb-8 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex min-w-[550px] items-start">

            {steps.map((step, index) => {
              const stepNumber = index + 1;
              const isActive =
                stepNumber === currentStep;
              const isComplete =
                stepNumber < currentStep;

              return (
                <div
                  key={step}
                  className="relative flex flex-1 flex-col items-center"
                  aria-current={
                    isActive ? "step" : undefined
                  }
                >
                  {index < steps.length - 1 && (
                    <div className="absolute left-1/2 top-5 h-px w-full bg-slate-200" />
                  )}

                  <div
                    className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold ${
                      isActive || isComplete
                        ? "bg-emerald-700 text-white"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {isComplete ? (
                      <CheckCircle2 size={21} />
                    ) : (
                      stepNumber
                    )}
                  </div>

                  <span
                    className={`mt-3 text-center text-sm ${
                      isActive
                        ? "font-semibold text-emerald-700"
                        : "text-slate-500"
                    }`}
                  >
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Rooftop upload section */}
<section
  className={
    showBill
      ? "hidden"
      : "rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8"
  }
>

          <h3 className="text-xl font-semibold">
            {roofFile
  ? "Rooftop Analysis"
  : "Upload Rooftop Image"}
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Select an aerial or satellite image of a
            commercial building.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png"
            className="hidden"
            onChange={(event) =>
              handleFileUpload(
                event.target.files?.[0]
              )
            }
          />

          {!preview ? (

            <div
              className="mt-6 flex min-h-72 flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-200 bg-emerald-50/40 p-8 text-center"
              onDragOver={(event) =>
                event.preventDefault()
              }
              onDrop={(event) => {
                event.preventDefault();
                handleFileUpload(
                  event.dataTransfer.files[0]
                );
              }}
            >

              <div className="mb-4 rounded-full bg-emerald-100 p-4">
                <UploadCloud
                  size={36}
                  className="text-emerald-700"
                />
              </div>

              <h4 className="font-semibold">
                Drag and drop your rooftop image
              </h4>

              <p className="mt-2 text-sm text-slate-500">
                JPG or PNG, up to 19 MB
              </p>

              <button
                type="button"
                onClick={() =>
                  fileInputRef.current?.click()
                }
                className="mt-5 flex cursor-pointer items-center gap-2 rounded-lg bg-emerald-700 px-6 py-3 font-medium text-white transition hover:bg-emerald-800"
              >
                <ImagePlus size={18} />
                Browse Files
              </button>
            </div>

          ) : (

            <div className="mt-6">

              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">

                <div className="flex items-center gap-3">
                  <CheckCircle2
                    className="shrink-0 text-emerald-600"
                    size={22}
                  />

                  <div>
                    <p className="break-all text-sm font-semibold">
                      {roofFile?.name}
                    </p>

                    <p className="text-xs text-slate-500">
                      {(
                        (roofFile?.size ?? 0) / 1024
                      ).toFixed(1)}{" "}
                      KB
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={removeImage}
                  className="flex cursor-pointer items-center gap-1 text-sm font-medium text-red-600"
                >
                  <X size={16} />
                  Remove
                </button>
              </div>

              {roofFile && preview && (
  <>
    <RoofAnalyzer
      key={preview}
      file={roofFile}
      preview={preview}
      result={roofResult}
      onResult={setRoofResult}
    />

    {roofResult && (
      <div className="mt-6 flex justify-end">

        <button
          type="button"
          onClick={() => {
            setBillStep(3);
            setReviewedBill(null);
            setShowBill(true);
          }}
          className="flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 font-semibold text-white hover:bg-emerald-800"
        >
          Continue to Electricity Bill
          <ArrowRight size={18} />
        </button>

      </div>
    )}
  </>
)}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}
        </section>

        {showBill && roofResult && (
  <div
    className={
      showResults
        ? "hidden"
        : "space-y-5"
    }
  >

    {/* Completed rooftop summary */}
    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div className="flex items-center gap-2 font-medium text-emerald-800">

          <CheckCircle2 size={20} />

          Rooftop Analysis Complete

        </div>

        <div className="text-sm text-emerald-800">

          Usable Roof Area:{" "}

          <strong>
            {roofResult.area.usable_roof_area_m2.toLocaleString()} m²
          </strong>

        </div>

      </div>

    </div>

    {/* Bill analysis component */}
    <BillAnalyzer
      onStepChange={setBillStep}
      onReview={setReviewedBill}
      onBack={() => {
        setShowBill(false);
        setBillStep(3);
        setReviewedBill(null);
      }}
    />

    {/* Verified bill information */}
    {reviewedBill && (

      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">

        <div className="flex items-center gap-2 font-semibold text-emerald-800">

          <CheckCircle2 size={20} />

          Electricity Bill Data Verified

        </div>

        <p className="mt-2 text-sm text-emerald-800">
          Your rooftop and reviewed electricity bill data
          are ready for solar feasibility assessment.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">

          <div className="rounded-lg bg-white p-4">

            <p className="text-xs text-slate-500">
              Billing Period Consumption
            </p>

            <p className="mt-1 text-xl font-bold">
              {reviewedBill.consumption_kwh.toLocaleString()} kWh
            </p>

          </div>

          <div className="rounded-lg bg-white p-4">

            <p className="text-xs text-slate-500">
              Estimated Annual Consumption
            </p>

            <p className="mt-1 text-xl font-bold text-emerald-700">
              {Math.round(
                reviewedBill.consumption_kwh *
                reviewedBill.billing_periods_per_year
              ).toLocaleString()} kWh
            </p>

          </div>

        </div>
        <div className="mt-5 flex justify-end">

  <button
    type="button"
    onClick={() => setShowResults(true)}
    className="flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 font-semibold text-white hover:bg-emerald-800"
  >
    Continue to Solar Assessment
    <ArrowRight size={18} />
  </button>

</div>

      </div>
      
    )}

  </div>
)}

{showResults && roofResult && reviewedBill && (

  <AssessmentDashboard

    roof={roofResult}

    bill={reviewedBill}

    onBack={() => {
      setShowResults(false);
    }}

    onStartOver={() => {
      setShowResults(false);
      setShowBill(false);
      setBillStep(3);
      setReviewedBill(null);
      removeImage();
    }}

  />

)}


        {/* Application capabilities */}
        <section className="mt-8 grid gap-5 md:grid-cols-3">

          {features.map((feature) => (
            <article
              key={feature.title}
              className="rounded-2xl border border-slate-200 bg-white p-6"
            >

              <div className="mb-4 inline-flex rounded-xl bg-emerald-50 p-3">
                <feature.icon
                  size={25}
                  className="text-emerald-700"
                />
              </div>

              <h4 className="font-semibold">
                {feature.title}
              </h4>

              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                {feature.description}
              </p>
            </article>
          ))}
        </section>

        <footer className="mt-10 border-t border-slate-200 py-6 text-center text-xs text-slate-500">
          SolarLens AI — Preliminary solar assessment
          prototype. Not a certified engineering design.
        </footer>
      </div>
    </main>
  );
}