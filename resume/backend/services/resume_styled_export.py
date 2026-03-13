"""Styled draft export that preserves the original file and stamps inline suggestions."""

import io
import json
import time
from uuid import uuid4

from flask import jsonify, make_response
from pypdf import PdfReader, PdfWriter, Transformation
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import ImageReader, simpleSplit
from reportlab.pdfgen import canvas

GENERATED_PDF_TTL_SECONDS = 20 * 60
GENERATED_PDF_MAX_ITEMS = 40
_generated_pdfs = {}


def _cleanup_generated_pdfs(now_ts):
    expired_keys = [
        key
        for key, payload in _generated_pdfs.items()
        if (now_ts - payload.get("created_at", 0)) > GENERATED_PDF_TTL_SECONDS
    ]
    for key in expired_keys:
        _generated_pdfs.pop(key, None)

    while len(_generated_pdfs) > GENERATED_PDF_MAX_ITEMS:
        oldest_key = min(
            _generated_pdfs.items(),
            key=lambda item: item[1].get("created_at", now_ts),
        )[0]
        _generated_pdfs.pop(oldest_key, None)


def _store_generated_pdf(*, pdf_bytes, request, public_backend_base_url=""):
    now_ts = time.time()
    _cleanup_generated_pdfs(now_ts)
    token = uuid4().hex
    _generated_pdfs[token] = {
        "created_at": now_ts,
        "pdf_bytes": pdf_bytes,
    }
    base_url = public_backend_base_url or request.host_url.rstrip("/")
    return jsonify(
        {
            "downloadUrl": f"{base_url}/resume/generated/{token}.pdf",
            "expiresInSeconds": GENERATED_PDF_TTL_SECONDS,
        }
    )


def get_generated_pdf_response(token):
    now_ts = time.time()
    _cleanup_generated_pdfs(now_ts)
    payload = _generated_pdfs.get(token)
    if not payload:
        return jsonify({"error": "Generated PDF not found or expired"}), 404

    pdf_bytes = payload.get("pdf_bytes")
    if not pdf_bytes:
        return jsonify({"error": "Generated PDF missing"}), 404

    out = make_response(pdf_bytes)
    out.headers["Content-Type"] = "application/pdf"
    out.headers["Content-Disposition"] = 'inline; filename="resume-updated.pdf"'
    return out


def _normalize_section(section):
    raw = (section or "general").strip().lower()
    if raw in {"summary", "experience", "projects", "skills", "education"}:
      return raw
    return "general"


def _normalize_suggestion_text(text):
    return (
        str(text or "")
        .replace("\r", " ")
        .replace("\n", " ")
        .strip()
        .lstrip("•*-0123456789. ")
        .lower()
    )


def _group_suggestions(suggestions):
    grouped = {
        "summary": [],
        "experience": [],
        "projects": [],
        "skills": [],
        "education": [],
        "general": [],
    }
    seen = {key: set() for key in grouped.keys()}
    for item in suggestions:
        if not isinstance(item, dict):
            continue
        text = item.get("text")
        if not isinstance(text, str) or not text.strip():
            continue
        section = _normalize_section(item.get("section"))
        normalized = _normalize_suggestion_text(text)
        if not normalized or normalized in seen[section]:
            continue
        seen[section].add(normalized)
        grouped[section].append(text.strip())
    return grouped


def _build_original_file_pdf(file_bytes, mime_type):
    writer = PdfWriter()

    if "pdf" in (mime_type or "").lower():
        reader = PdfReader(io.BytesIO(file_bytes))
        for page in reader.pages:
            writer.add_page(page)
        output = io.BytesIO()
        writer.write(output)
        return output.getvalue()

    if "image" in (mime_type or "").lower():
        packet = io.BytesIO()
        pdf = canvas.Canvas(packet, pagesize=letter)
        page_width, page_height = letter
        margin = 30
        available_width = page_width - (margin * 2)
        available_height = page_height - (margin * 2)

        image = ImageReader(io.BytesIO(file_bytes))
        image_width, image_height = image.getSize()
        scale = min(available_width / image_width, available_height / image_height)
        draw_width = image_width * scale
        draw_height = image_height * scale
        draw_x = (page_width - draw_width) / 2
        draw_y = (page_height - draw_height) / 2

        pdf.drawImage(image, draw_x, draw_y, width=draw_width, height=draw_height, preserveAspectRatio=True)
        pdf.save()
        packet.seek(0)
        return packet.read()

    raise ValueError("Unsupported file type for styled export")


def _build_inline_overlay(
    page_width,
    page_height,
    grouped_suggestions,
    *,
    content_offset_x,
    content_width,
):
    packet = io.BytesIO()
    pdf = canvas.Canvas(packet, pagesize=(page_width, page_height))
    box_width = 132
    margin = 16

    section_specs = {
        "summary": {
            "side": "right",
            "x": page_width - box_width - margin,
            "target_x": content_offset_x + (content_width * 0.54),
            "target_y_ratio": 0.18,
            "box_y_ratio": 0.11,
            "tone": "#E8F1FE",
        },
        "experience": {
            "side": "right",
            "x": page_width - box_width - margin,
            "target_x": content_offset_x + (content_width * 0.50),
            "target_y_ratio": 0.42,
            "box_y_ratio": 0.32,
            "tone": "#EAF7FB",
        },
        "projects": {
            "side": "right",
            "x": page_width - box_width - margin,
            "target_x": content_offset_x + (content_width * 0.50),
            "target_y_ratio": 0.63,
            "box_y_ratio": 0.56,
            "tone": "#EEF0FF",
        },
        "education": {
            "side": "right",
            "x": page_width - box_width - margin,
            "target_x": content_offset_x + (content_width * 0.48),
            "target_y_ratio": 0.82,
            "box_y_ratio": 0.78,
            "tone": "#F5EEFF",
        },
        "skills": {
            "side": "left",
            "x": margin,
            "target_x": content_offset_x + (content_width * 0.74),
            "target_y_ratio": 0.28,
            "box_y_ratio": 0.20,
            "tone": "#EAF9EE",
        },
        "general": {
            "side": "left",
            "x": margin,
            "target_x": content_offset_x + (content_width * 0.72),
            "target_y_ratio": 0.68,
            "box_y_ratio": 0.64,
            "tone": "#FFF7D6",
        },
    }
    section_labels = {
        "summary": "Summary",
        "experience": "Experience",
        "projects": "Projects",
        "education": "Education",
        "skills": "Skills",
        "general": "Notes",
    }

    def draw_callout(section_key, item_text, index_in_section):
        spec = section_specs[section_key]
        x = spec["x"]
        base_top = page_height * (1 - spec["box_y_ratio"])
        top = base_top - (index_in_section * 60)
        label = section_labels[section_key]
        cleaned_item = " ".join(
            segment.strip() for segment in item_text.replace("\r", "\n").split("\n") if segment.strip()
        )
        if not cleaned_item:
            return

        body_lines = simpleSplit(cleaned_item, "Helvetica", 8.4, box_width - 16)
        body_lines = body_lines[:3]
        box_height = 18 + (len(body_lines) * 10) + 8
        y = max(24, top - box_height)

        target_x = spec["target_x"]
        target_y = page_height * (1 - spec["target_y_ratio"]) - (index_in_section * 18)
        anchor_x = x if spec["side"] == "right" else x + box_width
        anchor_y = y + (box_height / 2)

        pdf.setStrokeColor(colors.HexColor("#94A3B8"))
        pdf.setLineWidth(0.8)
        pdf.line(anchor_x, anchor_y, target_x, target_y)
        pdf.setFillColor(colors.HexColor("#94A3B8"))
        pdf.circle(target_x, target_y, 2.1, stroke=0, fill=1)

        pdf.setFillColor(colors.HexColor(spec["tone"]))
        pdf.setStrokeColor(colors.HexColor("#94A3B8"))
        pdf.setLineWidth(0.8)
        pdf.roundRect(x, y, box_width, box_height, 8, fill=1, stroke=1)

        pdf.setFillColor(colors.HexColor("#0F172A"))
        pdf.setFont("Helvetica-Bold", 7.2)
        pdf.drawString(x + 8, y + box_height - 11, label.upper())

        current_y = y + box_height - 20
        pdf.setFont("Helvetica", 8.4)
        for line in body_lines:
            pdf.drawString(x + 8, current_y, line)
            current_y -= 10

    for section_key, items in grouped_suggestions.items():
        for index, item in enumerate(items[:3]):
            draw_callout(section_key, item, index)

    pdf.save()
    packet.seek(0)
    return packet.read()


def render_styled_draft_request(*, request, public_backend_base_url=""):
    if "file" not in request.files:
        return jsonify({"error": "No file provided"}), 400

    uploaded_file = request.files["file"]
    file_bytes = uploaded_file.read()
    mime_type = uploaded_file.mimetype or "application/pdf"
    file_name = uploaded_file.filename or "resume"
    suggestions_raw = request.form.get("suggestions", "[]")

    try:
        parsed_suggestions = json.loads(suggestions_raw)
    except json.JSONDecodeError:
        return jsonify({"error": "Invalid suggestions payload"}), 400

    if not isinstance(parsed_suggestions, list):
        return jsonify({"error": "Suggestions must be a list"}), 400

    grouped_suggestions = _group_suggestions(parsed_suggestions)
    if not any(grouped_suggestions.values()):
        return jsonify({"error": "No suggestions selected"}), 400

    try:
        original_pdf_bytes = _build_original_file_pdf(file_bytes, mime_type)
    except Exception as err:
        return jsonify({"error": str(err)}), 400

    writer = PdfWriter()
    reader = PdfReader(io.BytesIO(original_pdf_bytes))
    if not reader.pages:
        return jsonify({"error": "Source PDF has no pages"}), 400

    first_page = reader.pages[0]
    original_page_width = float(first_page.mediabox.width)
    original_page_height = float(first_page.mediabox.height)
    side_gutter = 156
    expanded_width = original_page_width + (side_gutter * 2)

    overlay_pdf_bytes = _build_inline_overlay(
        expanded_width,
        original_page_height,
        grouped_suggestions,
        content_offset_x=side_gutter,
        content_width=original_page_width,
    )
    overlay_reader = PdfReader(io.BytesIO(overlay_pdf_bytes))

    widened_first_page = writer.add_blank_page(
        width=expanded_width,
        height=original_page_height,
    )
    widened_first_page.merge_translated_page(first_page, side_gutter, 0)
    widened_first_page.merge_page(overlay_reader.pages[0])

    for page in reader.pages[1:]:
        writer.add_page(page)

    merged_output = io.BytesIO()
    writer.write(merged_output)
    pdf_bytes = merged_output.getvalue()

    delivery = (request.form.get("delivery") or "").strip().lower()
    if delivery == "url":
        return _store_generated_pdf(
            pdf_bytes=pdf_bytes,
            request=request,
            public_backend_base_url=public_backend_base_url,
        )

    out = make_response(pdf_bytes)
    out.headers["Content-Type"] = "application/pdf"
    out.headers["Content-Disposition"] = 'attachment; filename="resume-styled-draft.pdf"'
    return out
