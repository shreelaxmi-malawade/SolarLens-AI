# SolarLens AI

### AI-Powered Commercial Solar Feasibility Assessment

SolarLens AI is a full-stack application designed to simplify
preliminary commercial solar feasibility assessments by combining
computer vision, automated electricity bill processing, and
solar system sizing into a single interactive workflow.

The application identifies rooftop boundaries from aerial
imagery, extracts electricity consumption from utility bills,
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
    A[Upload Rooftop] --> B[Analyze Rooftop]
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
    C --> H[Roof Area Calculation]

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
| Computer Vision | OpenCV, Pillow |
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
| Monthly electricity consumption | 25,000 kWh |
| Billing periods per year | 12 |
| Panel rating | 400 W |
| Allocated panel area | 2.5 m² |
| Annual solar yield | 1,200 kWh/kW |

### Rooftop Analysis

| Metric | Result |
|---|---:|
| Detected roof pixels | 177,793 |
| Total estimated rooftop area | 7,111.72 m² |
| Estimated usable rooftop area | 4,978.2 m² |

### Solar System Comparison

| Metric | Maximum Rooftop System | Demand-Based System |
|---|---:|---:|
| Solar panels | 1,991 | 625 |
| DC system capacity | 796.4 kW | 250 kW |
| Annual generation | 955,680 kWh | 300,000 kWh |
| Annual building demand | 300,000 kWh | 300,000 kWh |
| Generation-to-demand ratio | 318.56% | 100% |

The annual demand-matched target requires approximately
1,562.5 m², representing 31.39% of the estimated usable rooftop.

These results are illustrative estimates and should not be
interpreted as certified engineering calculations.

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
│   │   ├── area_calculator.py
│   │   ├── ocr_engine.py
│   │   ├── document_processor.py
│   │   ├── bill_parser.py
│   │   └── solar_assessment.py
│   ├── tests/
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
│   ├── rooftop_images/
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
| POST | `/api/analyze-roof` | Segment rooftop imagery and calculate area |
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
through the `points` form field instead of a single point.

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
  "usable_roof_area_m2": 4978.2,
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

### Backend Test Results

| Module | Tests Passed |
|---|---:|
| Rooftop area calculation | 3 |
| Electricity bill parser | 4 |
| Solar assessment engine | 10 |
| Total | 17 |

Test coverage includes numerical calculations, invalid
inputs, empty rooftop masks, conflicting bill values,
unit validation, and insufficient roof capacity.

Frontend validation commands:

```powershell
cd frontend
npx tsc --noEmit
npm run lint
npm run build
```

The frontend production build was completed successfully.

The main end-to-end workflow was also manually tested
through the browser interface.

## Design Decisions

- Pretrained MobileSAM was used instead of training a new
  segmentation model, enabling rapid CPU-based development.

- Interactive point prompts reduce the ambiguity of identifying
  the target building in an aerial image.

- Manual polygon segmentation provides an alternative when
  automated segmentation is unsuitable.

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
- Rooftop obstacles are not individually detected or excluded.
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
- Rooftop obstacle and shading detection.
- Location-specific solar system modeling.
- Physical solar panel layout optimization.
- Additional utility bill templates and extraction methods.
- Multi-month electricity consumption analysis.
- Persistent project storage and user authentication.
- Cloud deployment and asynchronous analysis processing.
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

It is not affiliated with SolBid or any other commercial
solar provider and is not a substitute for professional solar
engineering, financial analysis, or installation design.