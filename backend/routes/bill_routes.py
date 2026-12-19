
from flask import Blueprint, request, jsonify

from services.document_processor import DocumentProcessor
from services.bill_parser import BillParser


bill_bp = Blueprint(
    "bill",
    __name__,
    url_prefix="/api"
)

document_processor = DocumentProcessor()


@bill_bp.post("/analyze-bill")
def analyze_bill():

    try:

        if "bill" not in request.files:

            return jsonify({
                "success": False,
                "error": "No electricity bill provided."
            }), 400

        bill_file = request.files["bill"]

        if not bill_file.filename:

            raise ValueError("No document selected.")

        # Extract document text
        document_result = (
            document_processor.process_document(bill_file)
        )

        extracted_text = document_result["text"]

        if not extracted_text.strip():

            return jsonify({
                "success": False,
                "error": "No readable text could be extracted."
            }), 422

        # Extract structured billing fields
        parsed_result = BillParser.parse(extracted_text)

        return jsonify({
            "success": True,
            "filename": bill_file.filename,
            "page_count": document_result["page_count"],
            "extraction_methods": [
                page["method"]
                for page in document_result["pages"]
            ],
            "extracted_text": extracted_text,
            "fields": parsed_result["fields"],
            "warnings": parsed_result["warnings"],
            "review_required": parsed_result[
                "review_required"
            ]
        }), 200

    except ValueError as exc:

        return jsonify({
            "success": False,
            "error": str(exc)
        }), 400

    except Exception:

        from flask import current_app

        current_app.logger.exception(
            "Electricity bill analysis failed."
        )

        return jsonify({
            "success": False,
            "error": "Electricity bill analysis failed."
        }), 500
