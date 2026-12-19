"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  FileText,
  UploadCloud,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  X,
  Info,
} from "lucide-react";

import { analyzeBill } from "@/lib/api";

import type {
  BillAnalysisResult,
  ReviewedBill,
} from "@/types";


interface BillAnalyzerProps {
  onStepChange: (step: 3 | 4) => void;
  onReview: (bill: ReviewedBill | null) => void;
  onBack: () => void;
}


const emptyDraft = {
  consumption_kwh: "",
  bill_amount: "",
  peak_demand_kw: "",
  billing_period: "",
  billing_periods_per_year: "12",
};


const reviewFields = [
  {
    key: "consumption_kwh",
    label: "Electricity Consumption (kWh)",
    type: "number",
    required: true,
  },
  {
    key: "bill_amount",
    label: "Total Bill Amount ($)",
    type: "number",
    required: false,
  },
  {
    key: "peak_demand_kw",
    label: "Peak Demand (kW)",
    type: "number",
    required: false,
  },
  {
    key: "billing_period",
    label: "Billing Period",
    type: "text",
    required: false,
  },
] as const;


export default function BillAnalyzer({
  onStepChange,
  onReview,
  onBack,
}: BillAnalyzerProps) {

  const [file, setFile] =
    useState<File | null>(null);

  const [result, setResult] =
    useState<BillAnalysisResult | null>(null);

  const [draft, setDraft] =
    useState(emptyDraft);

  const [loading, setLoading] =
    useState(false);

  const [confirmed, setConfirmed] =
    useState(false);

  const [error, setError] =
    useState("");

  const fileInputRef =
    useRef<HTMLInputElement>(null);

  const requestRef =
    useRef<AbortController | null>(null);


  useEffect(() => {
    return () => requestRef.current?.abort();
  }, []);


  // Handle document selection.
  function handleUpload(
    uploadedFile: File | undefined
  ) {

    if (!uploadedFile || loading) return;

    const extension = uploadedFile.name
      .split(".")
      .pop()
      ?.toLowerCase();

    if (
      !extension ||
      !["pdf", "png", "jpg", "jpeg"].includes(extension)
    ) {
      setError(
        "Please upload a PDF, JPG or PNG file."
      );
      return;
    }

    if (uploadedFile.size > 19 * 1024 * 1024) {
      setError(
        "Document size must be below 19 MB."
      );
      return;
    }

    setFile(uploadedFile);
    setResult(null);
    setDraft(emptyDraft);
    setError("");
    setConfirmed(false);

    onReview(null);
    onStepChange(3);
  }


  // Remove the current bill.
  function removeFile() {

    setFile(null);
    setResult(null);
    setDraft(emptyDraft);
    setError("");
    setConfirmed(false);

    onReview(null);
    onStepChange(3);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }


  // Call the Flask electricity bill API.
  async function handleAnalyze() {

    if (!file) {
      setError("Please upload an electricity bill.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);
    setDraft(emptyDraft);
    setConfirmed(false);

    onReview(null);
    onStepChange(3);

    const controller = new AbortController();

    requestRef.current = controller;

    try {

      const response = await analyzeBill(
        file,
        controller.signal
      );

      if (controller.signal.aborted) return;

      setResult(response);

      // Populate editable fields.
      setDraft({
        consumption_kwh: String(
          response.fields.consumption_kwh ?? ""
        ),
        bill_amount: String(
          response.fields.bill_amount ?? ""
        ),
        peak_demand_kw: String(
          response.fields.peak_demand_kw ?? ""
        ),
        billing_period:
          response.fields.billing_period ?? "",
        billing_periods_per_year: "12",
      });

      onStepChange(4);

    } catch (err) {

      if (!controller.signal.aborted) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to analyze electricity bill."
        );
      }

    } finally {

      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }


  // Update a field during human review.
  function updateField(
    key: keyof typeof emptyDraft,
    value: string
  ) {

    setDraft((previous) => ({
      ...previous,
      [key]: value,
    }));

    setConfirmed(false);
    setError("");
    onReview(null);
  }


  // Validate and confirm reviewed data.
  function handleConfirm() {

    setError("");

    const consumption = Number(
      draft.consumption_kwh
    );

    const billingPeriods = Number(
      draft.billing_periods_per_year
    );

    const billAmount =
      draft.bill_amount.trim() === ""
        ? null
        : Number(draft.bill_amount);

    const peakDemand =
      draft.peak_demand_kw.trim() === ""
        ? null
        : Number(draft.peak_demand_kw);

    if (
      draft.consumption_kwh.trim() === "" ||
      !Number.isFinite(consumption) ||
      consumption <= 0
    ) {
      setError(
        "Enter a valid positive electricity consumption."
      );
      return;
    }

    if (
      !Number.isFinite(billingPeriods) ||
      billingPeriods <= 0
    ) {
      setError(
        "Enter a valid number of billing periods per year."
      );
      return;
    }

    if (
      billAmount !== null &&
      !Number.isFinite(billAmount)
    ) {
      setError("Enter a valid bill amount.");
      return;
    }

    if (
      peakDemand !== null &&
      (
        !Number.isFinite(peakDemand) ||
        peakDemand < 0
      )
    ) {
      setError("Enter a valid peak demand.");
      return;
    }

    const reviewedBill: ReviewedBill = {
      consumption_kwh: consumption,
      bill_amount: billAmount,
      peak_demand_kw: peakDemand,
      billing_period:
        draft.billing_period.trim() || null,
      billing_periods_per_year: billingPeriods,
    };

    setConfirmed(true);
    onReview(reviewedBill);
  }


  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">

      {/* Header */}
      <div className="mb-6">

        <h3 className="text-xl font-semibold">
          {result
            ? "Review Electricity Bill"
            : "Upload Electricity Bill"}
        </h3>

        <p className="mt-1 text-sm text-slate-500">
          Upload a commercial electricity bill to
          extract consumption and billing information.
        </p>

      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg"
        className="hidden"
        onChange={(event) => {
          handleUpload(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      {/* Upload area */}
      {!file && (

        <div
          className="flex min-h-64 flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-200 bg-emerald-50/40 p-8 text-center"
          onDragOver={(event) =>
            event.preventDefault()
          }
          onDrop={(event) => {
            event.preventDefault();
            handleUpload(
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
            Drag and drop an electricity bill
          </h4>

          <p className="mt-2 text-sm text-slate-500">
            PDF, JPG or PNG, up to 19 MB
          </p>

          <button
            type="button"
            onClick={() =>
              fileInputRef.current?.click()
            }
            className="mt-5 rounded-lg bg-emerald-700 px-6 py-3 font-medium text-white hover:bg-emerald-800"
          >
            Browse Files
          </button>

        </div>
      )}

      {/* Selected document */}
      {file && (

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">

          <div className="flex min-w-0 items-center gap-3">

            <div className="rounded-lg bg-emerald-100 p-3">
              <FileText
                className="text-emerald-700"
                size={24}
              />
            </div>

            <div className="min-w-0">
              <p className="break-all text-sm font-semibold">
                {file.name}
              </p>

              <p className="text-xs text-slate-500">
                {(file.size / 1024).toFixed(1)} KB
              </p>
            </div>

          </div>

          <button
            type="button"
            disabled={loading}
            onClick={removeFile}
            className="flex items-center gap-1 text-sm font-medium text-red-600 disabled:opacity-50"
          >
            <X size={16} />
            Remove
          </button>

        </div>
      )}

      {/* Run extraction */}
      {file && !result && (

        <div className="mt-5 flex justify-end">

          <button
            type="button"
            disabled={loading}
            onClick={handleAnalyze}
            className="flex items-center gap-2 rounded-lg bg-emerald-700 px-6 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
          >

            {loading ? (
              <>
                <Loader2
                  className="animate-spin"
                  size={18}
                />
                Extracting Bill Data...
              </>
            ) : (
              <>
                <FileText size={18} />
                Analyze Electricity Bill
              </>
            )}

          </button>
        </div>
      )}

      {/* Extraction results */}
      {result && (

        <div className="mt-6 space-y-6">

          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">

            <div className="flex items-center gap-2 font-semibold text-emerald-800">
              <CheckCircle2 size={20} />
              Document Successfully Processed
            </div>

            <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">

              <div>
                <p className="text-xs text-emerald-700">
                  Extraction Method
                </p>

                <p className="font-medium">
                  {[...new Set(result.extraction_methods)]
                    .map((method) =>
                      method === "direct_pdf_text"
                        ? "Direct PDF Text Extraction"
                        : method === "ocr"
                          ? "Tesseract OCR"
                          : method
                    )
                    .join(" + ")}
                </p>
              </div>

              <div>
                <p className="text-xs text-emerald-700">
                  Pages Processed
                </p>

                <p className="font-medium">
                  {result.page_count}
                </p>
              </div>

            </div>
          </div>

          {/* Parsing warnings */}
          {result.warnings.length > 0 && (

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">

              <div className="mb-2 flex items-center gap-2 font-medium text-amber-800">
                <AlertTriangle size={18} />
                Extraction Warnings
              </div>

              <ul className="list-disc space-y-1 pl-6 text-sm text-amber-800">
                {result.warnings.map(
                  (warning, index) => (
                    <li key={index}>{warning}</li>
                  )
                )}
              </ul>

            </div>
          )}

          {/* Editable fields */}
          <div className="rounded-xl border border-slate-200 p-5">

            <h4 className="mb-1 font-semibold">
              Review Extracted Information
            </h4>

            <p className="mb-5 text-sm text-slate-500">
              Verify and correct these values against
              your original electricity bill.
            </p>

            <div className="grid gap-5 md:grid-cols-2">

              {reviewFields.map((field) => (

                <div key={field.key}>

                  <label
                    htmlFor={field.key}
                    className="text-sm font-medium"
                  >
                    {field.label}

                    {field.required && (
                      <span className="ml-1 text-red-500">
                        *
                      </span>
                    )}
                  </label>

                  <input
                    id={field.key}
                    type={field.type}
                    step={
                      field.type === "number"
                        ? "any"
                        : undefined
                    }
                    value={draft[field.key]}
                    onChange={(event) =>
                      updateField(
                        field.key,
                        event.target.value
                      )
                    }
                    placeholder="Enter value"
                    className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-600"
                  />

                </div>
              ))}

            </div>

            {/* Annualization assumption */}
            <div className="mt-5">

              <label
                htmlFor="billing-frequency"
                className="text-sm font-medium"
              >
                Billing Periods per Year
              </label>

              <input
                id="billing-frequency"
                type="number"
                step="any"
                min="0.01"
                value={draft.billing_periods_per_year}
                onChange={(event) =>
                  updateField(
                    "billing_periods_per_year",
                    event.target.value
                  )
                }
                className="mt-2 w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-emerald-600"
              />

              <p className="mt-2 text-xs text-slate-500">
                Use 12 for monthly bills, 6 for
                bills covering two months, or adjust
                according to the period covered.
              </p>

            </div>
          </div>

          {/* Raw extracted document text */}
          <details className="rounded-xl border border-slate-200 p-4">

            <summary className="cursor-pointer text-sm font-semibold">
              View Raw Extracted Text
            </summary>

            <pre className="mt-4 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
              {result.extracted_text}
            </pre>

          </details>

          {/* Verification reminder */}
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">

            <Info
              size={20}
              className="shrink-0"
            />

            <p>
              Automated document extraction may contain
              errors. Confirm the electricity consumption
              and billing frequency before continuing.
              Annual demand will be estimated using
              these reviewed values.
            </p>

          </div>

        </div>
      )}

      {/* Error message */}
      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Navigation */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">

        <button
          type="button"
          disabled={loading}
          onClick={onBack}
          className="flex items-center gap-2 rounded-lg border border-slate-300 px-5 py-3 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
        >
          <ArrowLeft size={17} />
          Back to Roof Analysis
        </button>

        {result && (
          <button
            type="button"
            disabled={confirmed}
            onClick={handleConfirm}
            className="flex items-center gap-2 rounded-lg bg-emerald-700 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:bg-emerald-600"
          >
            {confirmed ? (
              <>
                <CheckCircle2 size={18} />
                Bill Data Confirmed
              </>
            ) : (
              <>
                Confirm Bill Data
                <ArrowRight size={18} />
              </>
            )}
          </button>
        )}

      </div>

    </section>
  );
}