
from pathlib import Path
import pymupdf


output_dir = (
    Path(__file__).resolve().parent.parent
    / "sample_data"
    / "electricity_bills"
)

output_dir.mkdir(
    parents=True,
    exist_ok=True
)

document = pymupdf.open()

page = document.new_page(
    width=595,
    height=842
)

page.insert_text(
    (50, 70),
    "COMMERCIAL ELECTRICITY BILL",
    fontsize=20
)

page.insert_text(
    (50, 105),
    "Synthetic Sample - SolarLens AI",
    fontsize=12
)

lines = [
    "Customer: Sample Commercial Property",
    "Account Number: DEMO-1001",
    "Billing Period: November 2026",
    "Electricity Usage: 25,000 kWh",
    "Peak Demand: 120 kW",
    "Total Amount Due: $4,250.00"
]

for index, line in enumerate(lines):

    page.insert_text(
        (50, 170 + index * 40),
        line,
        fontsize=14
    )

pdf_path = output_dir / "sample_bill.pdf"
image_path = output_dir / "sample_bill.png"

document.save(str(pdf_path))

pixmap = page.get_pixmap(dpi=200)

pixmap.save(str(image_path))

document.close()

print("Sample PDF created:", pdf_path)
print("Sample image created:", image_path)
