# SolarLens AI

### AI-Powered Commercial Solar Feasibility Assessment

SolarLens AI is a full-stack application designed to simplify
preliminary commercial solar feasibility assessments by combining
computer vision, automated electricity bill processing, and
solar system sizing into a single interactive workflow.

The application identifies rooftop boundaries from aerial
imagery, optionally identifies potential rooftop obstructions,
extracts electricity consumption from utility bills,
and compares estimated solar generation with annual building
electricity demand.

## Motivation

Commercial solar assessment requires evaluating both the
physical space available for solar installation and the
electricity requirements of a building.

SolarLens AI explores how machine learning, computer vision,
document processing, and software engineering can be combined
to streamline this preliminary evaluation process.

This project was developed as an exploratory prototype to
demonstrate the practical application of AI and full-stack
development in the renewable energy industry.

## Key Features

### AI-Powered Rooftop Analysis

- Point-prompted rooftop segmentation using pretrained MobileSAM.
- CPU-based machine learning inference.
- Interactive rooftop selection through the web interface.
- Manual polygon segmentation as an alternative to AI segmentation.
- Original-image coordinate transformation.
- Visual segmentation overlays.
- Configurable image scale and usable rooftop percentage.
- Estimated total and usable rooftop area.

### Automatic and Manual Rooftop Obstacle Detection

- Optional OpenCV-based detection of potential obstructions within the rooftop mask.
- Multi-scale morphological top-hat and black-hat operations to identify
  bright and dark contrast regions.
- Contour filtering and approximate bounding-region footprints.
- Adjustable contrast threshold (10–40, default 22).
- Green rooftop overlay, orange automatic candidates, and blue manual regions.
- Human-in-the-loop correction: review automatic results and add missed
  obstacles by clicking two opposite corners of a rectangle.
- Undo or clear manual selections and re-analyze the rooftop.
- Automatic-only, manual-only, hybrid, and disabled obstacle modes.
- Binary mask union prevents double-counting overlapping regions; each
  obstacle footprint is restricted to the selected roof.
- Obstacle coverage, candidate count, and remaining area estimates.
- Obstacle-aware solar sizing with user review of candidate regions.

Automatic obstacle detection is a classical computer vision heuristic, not
a trained equipment classifier. It is disabled by default. Automatic and
manual obstacle selections work with either AI or manual rooftop segmentation.

### Electricity Bill Intelligence

- Support for PDF, JPG, JPEG, and PNG electricity bills.
- Direct PDF text extraction using PyMuPDF.
- Image preprocessing and Tesseract OCR for scanned documents.
- Rule-based extraction of electricity consumption, total bill
  amount, peak demand, and billing period.
- Editable extracted information.
- Human-in-the-loop verification.
- Annual electricity demand estimation.

### Solar Feasibility Assessment

- Estimated maximum rooftop solar capacity.
- Approximate number of solar panels.
- Annual solar generation estimates.
- Annual generation-to-demand comparison.
- Demand-based solar system sizing.
- Roof-constrained system capacity.
- Configurable panel rating, allocated panel area,
  and annual solar yield.
- Interactive energy comparison charts.
- JSON assessment report export.

## Application Workflow

```mermaid
flowchart LR
    A[Upload Rooftop] --> B[Analyze Rooftop and Review or Add Obstacles]
    B --> C[Upload Electricity Bill]
    C --> D[Review Extracted Data]
    D --> E[Solar Feasibility Results]
```

## System Architecture

```mermaid
flowchart TD
    A[Next.js and React Frontend]
    B[Flask REST API]

    A <-->|HTTP and JSON| B

    B --> C[Rooftop Analysis Service]
    B --> D[Electricity Bill Service]
    B --> E[Solar Assessment Service]

    C --> F[MobileSAM and PyTorch]
    C --> G[OpenCV and Shapely]
    F --> Q[Rooftop Mask]
    G --> Q
    Q --> P[Optional OpenCV Obstacle Detection]
    Q --> R[Manual Obstacle Rectangle Mask]
    A --> R
    P --> S[Union of Optional Obstacle Masks]
    R --> S
    Q --> H[Roof Area Calculation]
    S --> H

    D --> I[PyMuPDF]
    D --> J[Tesseract OCR]
    D --> K[Bill Field Extraction]

    H --> L[Reviewed Rooftop Data]
    K --> M[Human Verified Bill Data]

    L --> A
    M --> A

    E --> N[System Sizing and Energy Estimates]
    N --> A
    A --> O[Interactive Dashboard and JSON Report]
```

The architecture separates presentation, API routing, machine
learning inference, document processing, and solar assessment
business logic into independent modules.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS, Lucide React |
| Visualization | Recharts |
| Backend | Python, Flask, Flask-CORS |
| Machine Learning | MobileSAM, PyTorch, TorchVision |
| Computer Vision | OpenCV morphology, contour processing, Pillow |
| Geometry Processing | Shapely |
| PDF Processing | PyMuPDF |
| Optical Character Recognition | Tesseract, PyTesseract |
| Data Processing | NumPy, Regular Expressions |
| Testing | Pytest, TypeScript, ESLint |
| Version Control | Git |

## Sample Assessment Results

The following results were generated using a demonstration
commercial rooftop image and a synthetic monthly electricity bill.

### Input Assumptions

| Parameter | Value |
|---|---:|
| Image scale | 0.2 m/pixel |
| Usable roof percentage | 70% |
| Obstacle contrast threshold (when enabled) | 22 |
| Monthly electricity consumption | 25,000 kWh |
| Billing periods per year | 12 |
| Panel rating | 400 W |
| Allocated panel area | 2.5 m² |
| Annual solar yield | 1,200 kWh/kW |

### Rooftop Analysis and Solar System Comparison (Automatic Detection)

| Metric | Obstacle Detection Disabled | Obstacle Detection Enabled |
|---|---:|---:|
| Detected roof pixels | 177,793 | 177,793 |
| Total estimated rooftop area | 7,111.72 m² | 7,111.72 m² |
| Potential obstacle candidate regions | — | 4 |
| Potential obstacle area | — | 529.32 m² |
| Potential obstacle coverage | — | 7.44% |
| Remaining rooftop area | 7,111.72 m² | 6,582.40 m² |
| Estimated usable rooftop area | 4,978.20 m² | 4,607.68 m² |
| Maximum solar panels | 1,991 | 1,843 |
| Maximum DC capacity | 796.4 kW | 737.2 kW |
| Maximum annual generation | 955,680 kWh | 884,640 kWh |
| Annual building demand | 300,000 kWh | 300,000 kWh |
| Maximum generation-to-demand ratio | 318.56% | 294.88% |

The demand-based system is unchanged in both scenarios: 625 panels,
250 kW DC capacity, and an estimated 300,000 kWh of annual generation.
The target requires approximately 1,562.5 m², or 31.39% of usable
area without obstacle detection and 33.91% with obstacle detection.

These results demonstrate the downstream impact of the optional
obstacle detection stage. Candidate regions are not verified individual
objects. Manual selections can further reduce usable area when they cover previously
unexcluded roof pixels; no manual regions are included in this baseline table.
Both scenarios use the same illustrative image scale and system
assumptions; the results are not certified engineering calculations.

## Project Structure

```text
SolarLens-AI/
├── backend/
│   ├── models/
│   ├── routes/
│   │   ├── roof_routes.py
│   │   ├── bill_routes.py
│   │   └── assessment_routes.py
│   ├── services/
│   │   ├── image_preprocessor.py
│   │   ├── roof_segmenter.py
│   │   ├── obstacle_detector.py
│   │   ├── area_calculator.py
│   │   ├── ocr_engine.py
│   │   ├── document_processor.py
│   │   ├── bill_parser.py
│   │   └── solar_assessment.py
│   ├── tests/
│   │   ├── test_area_calculator.py
│   │   ├── test_bill_parser.py
│   │   ├── test_obstacle_detector.py
│   │   ├── test_manual_obstacle_selection.py
│   │   └── test_solar_assessment.py
│   ├── app.py
│   ├── config.py
│   ├── generate_sample_bill.py
│   ├── requirements.txt
│   └── requirements-lock.txt
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   │   ├── RoofAnalyzer.tsx
│   │   │   ├── BillAnalyzer.tsx
│   │   │   └── AssessmentDashboard.tsx
│   │   ├── lib/
│   │   └── types/
│   ├── package.json
│   └── .env.example
├── sample_data/
│   ├── rooftop_images/ (local; not tracked)
│   └── electricity_bills/
├── .gitignore
└── README.md
```

## Installation and Setup

The following instructions use Windows PowerShell.
The application was developed and tested using CPU-based
inference on Windows.

### Prerequisites

- Python 3.11
- Node.js 22
- npm
- Git
- Tesseract OCR

### 1. Backend Setup

From the repository root:

```powershell
cd backend

python -m venv .venv

.\.venv\Scripts\Activate.ps1

python -m pip install --upgrade pip
```

Install the CPU versions of PyTorch and TorchVision:

```powershell
python -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
```

Install the remaining backend dependencies:

```powershell
python -m pip install -r requirements.txt
```

Install the MobileSAM version used by this project:

```powershell
python -m pip install "git+https://github.com/ChaoningZhang/MobileSAM.git@f706ad9c4eb7f219c00d9050e46328518ffb65d2"
```

The `requirements-lock.txt` file contains the package versions
recorded from the working development environment.

### 2. MobileSAM Model Checkpoint

Download the pretrained model checkpoint from the official
MobileSAM repository:

[Download MobileSAM Weights](https://github.com/ChaoningZhang/MobileSAM/blob/master/weights/mobile_sam.pt)

Create the model directory if necessary:

```powershell
New-Item -ItemType Directory -Force models
```

Place the downloaded model checkpoint at:

```text
backend/models/mobile_sam.pt
```

The application uses the `vit_t` model architecture and
CPU-based inference.

The model checkpoint is not included in this repository.

### 3. Tesseract OCR Setup

Install Tesseract OCR on your computer.

Verify the installation:

```powershell
tesseract --version
```

The default Windows executable location used by the backend is:

```text
C:\Program Files\Tesseract-OCR\tesseract.exe
```

If necessary, configure a different executable location
using the TESSERACT_PATH environment variable.

### 4. Start the Flask Backend

From the backend directory with the Python virtual
environment activated:

```powershell
python app.py
```

The backend runs at:

```text
http://127.0.0.1:5000
```

You can check the backend connection at:

```text
http://127.0.0.1:5000/api/health
```

### 5. Frontend Setup

Open a separate terminal and navigate to the frontend directory:

```powershell
cd frontend
```

Install frontend dependencies:

```powershell
npm ci
```

Create the local environment configuration:

```powershell
Copy-Item .env.example .env.local
```

Start the frontend:

```powershell
npm run dev
```

Open the application at:

```text
http://localhost:3000
```

### 6. Generate Sample Bill Data

From the backend directory:

```powershell
python generate_sample_bill.py
```

This creates synthetic sample electricity bills for testing
PDF extraction and image-based OCR.

For rooftop analysis, provide an aerial image that you
have permission to use and enter its image scale.

## REST API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check backend availability |
| POST | `/api/analyze-roof` | Segment rooftop imagery, optionally detect obstacles, and calculate area |
| POST | `/api/analyze-bill` | Extract electricity bill information |
| POST | `/api/solar-assessment` | Generate preliminary solar assessment |

### Rooftop Analysis API

Content type: `multipart/form-data`

AI mode request parameters:

- `image`: Rooftop image file
- `mode`: ai
- `x`: Original image pixel coordinate
- `y`: Original image pixel coordinate
- `meters_per_pixel`: Image scale
- `usable_percentage`: Estimated usable roof proportion

Manual mode accepts a JSON array of polygon points
through the `points` form field instead of a single point, with
`mode=manual`.

Optional parameters for both modes:

| Parameter | Default | Description |
|---|---|---|
| `detect_obstacles` | `false` | Enable heuristic obstacle detection using `true`. |
| `obstacle_contrast_threshold` | `22` | Integer contrast threshold from 10 to 40 when automatic detection is enabled. |
| `manual_obstacles` | `[]` | JSON array of up to 100 rectangles in original-image pixel coordinates. |

A rectangle is represented as:

```json
[
  {"x": 310, "y": 175, "width": 45, "height": 20}
]
```

Coordinates and dimensions must be integers, with positive dimensions and
image-bounded rectangles. Rectangles wholly outside the roof are rejected;
partially outside selections are clipped to the roof mask. Set
`detect_obstacles=true` and include manual rectangles for hybrid mode,
or leave automatic detection disabled for manual-only obstacle selection.
The frontend sends both settings when re-analyzing the roof.

Example AI-mode request from the backend directory (place an authorized
rooftop image at the indicated local path and choose a point inside its roof):

```powershell
curl.exe -X POST "http://127.0.0.1:5000/api/analyze-roof" `
  -F "image=@../sample_data/rooftop_images/sample_roof.jpg" `
  -F "mode=ai" `
  -F "x=463" `
  -F "y=294" `
  -F "meters_per_pixel=0.2" `
  -F "usable_percentage=70" `
  -F "detect_obstacles=true" `
  -F "obstacle_contrast_threshold=22"
```

The coordinates and scale above reproduce the demonstration assumptions;
adjust them for other images.

The response includes the segmentation mode, image dimensions, an area
summary, and a PNG overlay encoded as a data URI. The
`obstacle_detection` object indicates whether detection is enabled and
includes candidate count, candidate bounding regions, method, and review
status; the contrast threshold is reported when detection is enabled.
Candidate regions use original-image pixel coordinates (`x`, `y`,
`width`, `height`). Additional response fields include
`automatic_enabled`, `automatic_candidate_count`,
`automatic_candidate_regions`, `manual_region_count`, and `manual_regions`.
The method is `opencv_multiscale_morphology`, `manual_rectangles`,
`hybrid`, or null. The total candidate count is a count of regions,
not a verified count of individual physical obstacles.

When detection is enabled, the `area` object additionally reports
`obstacle_pixels`, `obstacle_area_m2`, `obstacle_percentage`,
`remaining_roof_pixels`, and `remaining_roof_area_m2`.

Usable area is calculated as:

```text
total roof area = roof pixel count × (meters per pixel)²
combined obstacle mask = (automatic mask OR manual mask) AND roof mask
potential obstacle area = combined obstacle pixel count × (meters per pixel)²
remaining roof area = total roof area − potential obstacle area
usable roof area = remaining roof area × usable percentage / 100
```

When automatic detection is disabled and no manual regions are selected,
the original roof-area calculation is used.
The utilization percentage represents additional allowances for spacing,
access, and other constraints when obstacle footprints are excluded.

### Electricity Bill API

Content type: `multipart/form-data`

Request parameter:

- `bill`: PDF or supported image file

The response contains extracted fields, raw document text,
extraction methods, and review warnings.

### Solar Assessment API

Content type: `application/json`

Example request:

```json
{
  "usable_roof_area_m2": 4607.68,
  "consumption_kwh": 25000,
  "panel_wattage": 400,
  "panel_area_m2": 2.5,
  "annual_yield": 1200,
  "billing_periods_per_year": 12
}
```

The API returns annual electricity demand, maximum
rooftop system estimates, demand-based system estimates,
assessment status, assumptions, and limitations.

## Testing

Run the automated backend unit tests:

```powershell
cd backend
python -m pytest tests -v
```

### Backend Unit Tests

| Module | Test Cases |
|---|---:|
| Rooftop area calculation | 3 |
| Electricity bill parser | 4 |
| Obstacle detector | 6 |
| Manual obstacle selection | 8 |
| Solar assessment engine | 10 |
| **Total** | **31** |

Test coverage includes numerical calculations, invalid
inputs, empty rooftop masks, conflicting bill values,
unit validation, and insufficient roof capacity. Obstacle tests cover
uniform rooftop imagery, bright and dark synthetic obstructions, exclusion
of objects outside the roof, area subtraction, invalid mask dimensions,
and disabled detection.

Manual selection tests cover rectangle validation, overlap handling, partial
roof clipping, wholly outside selections, empty input, hybrid mask union,
and invalid collections. The previous 23-test regression suite passed
before the manual selection extension; the updated suite contains 31 tests.
These tests verify software behavior, not real-world obstacle detection accuracy.

Frontend validation commands:

```powershell
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```

ESLint, TypeScript checking, and the frontend production build are used
to validate the frontend after changes.

The main end-to-end workflow was also manually tested
through the browser interface, including obstacle overlays and the
updated solar assessment dashboard. Thresholds 14, 18, 22, 26, and 30
were also explored on the demonstration image; threshold 22 remains an
illustrative default rather than a statistically optimized setting.
The manual selection extension was also exercised through the interface.

## Design Decisions

- Pretrained MobileSAM was used instead of training a new
  segmentation model, enabling rapid CPU-based development.

- Interactive point prompts reduce the ambiguity of identifying
  the target building in an aerial image.

- Manual polygon segmentation provides an alternative when
  automated segmentation is unsuitable.

- Classical OpenCV morphology was used for optional obstacle detection
  to avoid the need for an additional trained model or labeled dataset.
  Top-hat and black-hat transforms highlight local bright and dark features
  at multiple scales; contour filtering produces candidate footprints
  within the roof mask.

- Human-in-the-loop manual obstacle selection complements automatic detection.
  Users can add approximate rectangular footprints for missed equipment,
  undo or clear selections, and re-analyze before continuing.

- Automatic and manual masks are combined using a logical OR operation,
  restricted to the rooftop mask, and counted once per pixel. The same
  area calculator and solar sizing engine are reused. The interface
  invalidates previous results when selections change.

- Direct PDF text extraction is preferred when text is available,
  with OCR used for scanned documents and images.

- User verification is required before extracted electricity
  consumption is used in the solar assessment.

- Deterministic calculations are used for solar sizing to make
  the assessment logic interpretable.

- A modular REST API architecture separates processing logic
  from the frontend and supports potential external integration.

## Limitations

- Roof area accuracy depends on the supplied image scale.
- Obstacle detection is optional and estimates potential obstruction
  footprints, not verified equipment boundaries or object classes.
- Low-contrast or small structures may be missed; shadows, roof edges
  and texture may produce false detections. Candidate regions may overlap
  or represent parts of the same structure.
- Manual rectangles are approximate, depend on user review, and may include
  surrounding roof pixels. The current interface can add missed regions
  but cannot remove individual false-positive automatic candidates.
- The obstacle detector has not been validated against an annotated
  dataset of rooftop obstructions. Threshold sensitivity was explored
  on a single demonstration image.
- The remaining area utilization percentage is an assumption, not a
  substitute for clearance, access, or layout engineering.
- Panel counts are based on area approximations rather
  than physical panel placement.
- Annual solar yield is configurable but not location-specific.
- Annual electricity demand is extrapolated from the
  reviewed billing period.
- Bill extraction rules may not handle every utility bill format.
- Segmentation performance has not been formally validated
  against a labeled rooftop dataset.
- Annual generation does not represent actual self-consumption,
  hourly energy coverage, or electricity bill savings.
- Structural, electrical, shading, and regulatory feasibility
  require professional assessment.

## Future Enhancements

- Geographic solar production integration using PVWatts.
- Automatic aerial imagery retrieval and scale calibration.
- Train and validate a rooftop equipment detection or segmentation model
  using annotated aerial imagery.
- Add removal or editing of individual automatic obstacle candidates and
  location-specific shading analysis.
- Location-specific solar system modeling.
- Physical solar panel layout optimization.
- Additional utility bill templates and extraction methods.
- Multi-month electricity consumption analysis.
- Persistent project storage and user authentication.
- Asynchronous analysis processing for larger workloads.
- Expanded automated integration and frontend testing.

## Acknowledgments

This project uses the pretrained MobileSAM model developed
by the MobileSAM authors.

- [MobileSAM](https://github.com/ChaoningZhang/MobileSAM)
- [PyTorch](https://pytorch.org/)
- [OpenCV](https://opencv.org/)
- [Tesseract OCR](https://github.com/tesseract-ocr/tesseract)
- [PyMuPDF](https://github.com/pymupdf/PyMuPDF)
- [Next.js](https://nextjs.org/)
- [Flask](https://flask.palletsprojects.com/)
- [Recharts](https://recharts.org/)

## Author

**Shreelaxmi K. Malawade**

Master of Science in Computer Science  
Worcester Polytechnic Institute (WPI)

- [GitHub](https://github.com/shreelaxmi-malawade)

## Disclaimer

SolarLens AI is an independent educational prototype intended
for preliminary solar feasibility exploration.

It currently runs locally and is not provided as a hosted service.

It is not affiliated with SolBid or any other commercial
solar provider and is not a substitute for professional solar
engineering, financial analysis, or installation design.
