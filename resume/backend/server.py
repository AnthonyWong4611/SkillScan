import io
import json
import os
import time
from uuid import uuid4

from dotenv import load_dotenv
from flask import Flask, jsonify, make_response, request
from flask_cors import CORS
from google import genai
from google.genai import types
from pypdf import PdfReader
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

from services.job_recommendations import (
    MissingCredentialsError,
    ProviderRequestError,
    fetch_recommendations,
)
from services.literacy_score import compute_literacy_score
from services.resume_analysis import (
    ModelOutputError,
    analyze_resume,
    repair_json_with_model,
    strip_fences,
)

# setup
load_dotenv()

app = Flask(__name__)
allowed_origins_env = os.environ.get("ALLOWED_ORIGINS", "")
if allowed_origins_env:
    allowed_origins = [
        origin.strip() for origin in allowed_origins_env.split(",") if origin.strip()
    ]
else:
    # Safe defaults for local development; override with ALLOWED_ORIGINS in production.
    allowed_origins = [
        "http://localhost:3000",
        "http://localhost:19006",
        "http://localhost:8081",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:19006",
        "http://127.0.0.1:8081",
    ]
CORS(
    app,
    resources={r"/*": {"origins": allowed_origins}},
    supports_credentials=False,
)

GEMINI_KEY = os.environ.get("GEMINI_API_KEY")
if not GEMINI_KEY:
    raise RuntimeError("GEMINI_API_KEY not set")
client = genai.Client(api_key=GEMINI_KEY)

ADZUNA_APP_ID = os.environ.get("ADZUNA_APP_ID")
ADZUNA_APP_KEY = os.environ.get("ADZUNA_APP_KEY")
ADZUNA_COUNTRY = os.environ.get("ADZUNA_COUNTRY", "us")
PUBLIC_BACKEND_BASE_URL = os.environ.get("PUBLIC_BACKEND_BASE_URL", "").strip()
GENERATED_PDF_TTL_SECONDS = 20 * 60
GENERATED_PDF_MAX_ITEMS = 40
generated_pdfs = {}


@app.get("/")
def health():
    return "backend alive"


def _build_pdf_from_text(content):
    packet = io.BytesIO()
    pdf = canvas.Canvas(packet, pagesize=letter)
    _, height = letter
    margin_x = 46
    top_y = height - 44
    y = top_y
    line_height = 12
    section_headers = {
        "SUMMARY",
        "EXPERIENCE",
        "EDUCATION",
        "SKILLS",
        "PROJECTS",
        "CERTIFICATIONS",
        "LEADERSHIP",
        "ACTIVITIES",
    }

    lines = (content or "").splitlines()
    first_nonempty_seen = False
    for raw in lines:
        line = (raw or "").rstrip()
        stripped = line.strip()
        if not stripped:
            y -= 7
            if y < 44:
                pdf.showPage()
                y = top_y
            continue

        normalized = stripped.rstrip(":").upper()
        if not first_nonempty_seen:
            pdf.setFont("Times-Bold", 20)
            first_nonempty_seen = True
        elif normalized in section_headers:
            pdf.setFont("Times-Bold", 12)
        elif stripped.startswith(("•", "-", "*")):
            pdf.setFont("Times-Roman", 10)
        elif "@" in stripped or "linkedin" in stripped.lower() or "github" in stripped.lower():
            pdf.setFont("Times-Roman", 9.5)
        elif stripped.isupper() and len(stripped.split()) <= 8:
            pdf.setFont("Times-Bold", 10.5)
        else:
            pdf.setFont("Times-Roman", 10)

        pdf.drawString(margin_x, y, line)
        y -= line_height
        if y < 44:
            pdf.showPage()
            y = top_y

    pdf.save()
    packet.seek(0)
    return packet.read()


def _extract_pdf_text(file_bytes):
    try:
        reader = PdfReader(io.BytesIO(file_bytes))
        pages = [(page.extract_text() or "") for page in reader.pages]
        return "\n".join(pages).strip()
    except Exception as err:
        print("PDF extract failed:", err)
        return ""


def _apply_text_edits(original_text, edits):
    updated = original_text or ""
    applied = 0
    for edit in edits:
        if not isinstance(edit, dict):
            continue
        find = edit.get("find")
        replace = edit.get("replace")
        if not isinstance(find, str) or not isinstance(replace, str):
            continue
        if not find.strip():
            continue
        if find in updated:
            updated = updated.replace(find, replace, 1)
            applied += 1
    return updated, applied


def _cleanup_generated_pdfs(now_ts):
    expired_keys = [
        key
        for key, payload in generated_pdfs.items()
        if (now_ts - payload.get("created_at", 0)) > GENERATED_PDF_TTL_SECONDS
    ]
    for key in expired_keys:
        generated_pdfs.pop(key, None)

    while len(generated_pdfs) > GENERATED_PDF_MAX_ITEMS:
        oldest_key = min(
            generated_pdfs.items(),
            key=lambda item: item[1].get("created_at", now_ts),
        )[0]
        generated_pdfs.pop(oldest_key, None)


@app.post("/analyze")
def analyze():
    try:
        if "file" not in request.files:
            return jsonify({"error": "No file provided"}), 400

        uploaded_file = request.files["file"]
        file_bytes = uploaded_file.read()
        mime_type = uploaded_file.mimetype
        print("Detected mime:", mime_type)

        parsed = analyze_resume(client, file_bytes, mime_type)
        parsed["literacy_score"] = compute_literacy_score(parsed)
        print("Parsed resume:\n" + json.dumps(parsed, indent=2, ensure_ascii=False))
        return jsonify(parsed)
    except ModelOutputError as err:
        print("Analyze parsing error:", err)
        return jsonify({"error": "Invalid model output"}), 502
    except Exception as err:
        print("ERROR:", err)
        return jsonify({"error": str(err)}), 500


@app.post("/resume/apply-fixes")
def apply_fixes():
    try:
        if "file" not in request.files:
            return jsonify({"error": "No file provided"}), 400

        uploaded_file = request.files["file"]
        file_bytes = uploaded_file.read()
        mime_type = uploaded_file.mimetype or "application/pdf"
        changes_raw = request.form.get("changes", "[]")

        try:
            parsed_changes = json.loads(changes_raw)
        except json.JSONDecodeError:
            return jsonify({"error": "Invalid changes payload"}), 400

        if not isinstance(parsed_changes, list):
            return jsonify({"error": "Changes must be a list"}), 400

        changes = [
            item.strip() for item in parsed_changes if isinstance(item, str) and item.strip()
        ]
        if not changes:
            return jsonify({"error": "No changes selected"}), 400

        changes_block = "\n".join([f"- {change}" for change in changes])
        original_text = _extract_pdf_text(file_bytes) if "pdf" in mime_type.lower() else ""

        revised_text = ""
        if original_text:
            edit_plan = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=(
                    "You are editing an existing resume text.\n"
                    "Task: apply requested fixes with MINIMAL edits, preserving formatting.\n"
                    "Return ONLY JSON array, each item:\n"
                    '{"find":"exact snippet from original","replace":"updated snippet"}\n'
                    "Rules:\n"
                    "- 'find' must be copied verbatim from original text.\n"
                    "- Keep same section order and line style.\n"
                    "- Do not rewrite untouched lines.\n"
                    "- Make at most 12 edits.\n\n"
                    f"Requested fixes:\n{changes_block}\n\n"
                    f"Original text:\n{original_text[:24000]}"
                ),
            )
            edits_text = strip_fences(edit_plan.text or "")
            try:
                edits = json.loads(edits_text)
            except Exception:
                try:
                    edits = repair_json_with_model(client, edits_text)
                except Exception:
                    edits = []
            if not isinstance(edits, list):
                edits = []
            revised_text, applied_count = _apply_text_edits(original_text, edits)
            if applied_count == 0:
                revised_text = original_text
        else:
            # Fallback for non-PDF uploads.
            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=[
                    types.Content(
                        role="user",
                        parts=[
                            types.Part(
                                inline_data=types.Blob(data=file_bytes, mime_type=mime_type)
                            ),
                            types.Part(
                                text=(
                                    "You are a professional resume writer.\n"
                                    "Rewrite the resume with requested fixes.\n"
                                    "Return plain text only.\n"
                                    f"Requested fixes:\n{changes_block}\n"
                                )
                            ),
                        ],
                    )
                ],
            )
            revised_text = strip_fences(response.text or "")

        if not revised_text:
            return jsonify({"error": "Model did not return revised content"}), 502

        pdf_bytes = _build_pdf_from_text(revised_text)
        delivery = (request.form.get("delivery") or "").strip().lower()
        if delivery == "url":
            now_ts = time.time()
            _cleanup_generated_pdfs(now_ts)
            token = uuid4().hex
            generated_pdfs[token] = {
                "created_at": now_ts,
                "pdf_bytes": pdf_bytes,
            }
            base_url = PUBLIC_BACKEND_BASE_URL or request.host_url.rstrip("/")
            return jsonify(
                {
                    "downloadUrl": f"{base_url}/resume/generated/{token}.pdf",
                    "expiresInSeconds": GENERATED_PDF_TTL_SECONDS,
                }
            )

        out = make_response(pdf_bytes)
        out.headers["Content-Type"] = "application/pdf"
        out.headers["Content-Disposition"] = 'attachment; filename="resume-updated.pdf"'
        return out
    except Exception as err:
        print("APPLY_FIXES ERROR:", err)
        return jsonify({"error": str(err)}), 500


@app.get("/resume/generated/<token>.pdf")
def get_generated_pdf(token):
    now_ts = time.time()
    _cleanup_generated_pdfs(now_ts)
    payload = generated_pdfs.get(token)
    if not payload:
        return jsonify({"error": "Generated PDF not found or expired"}), 404

    pdf_bytes = payload.get("pdf_bytes")
    if not pdf_bytes:
        return jsonify({"error": "Generated PDF missing"}), 404

    out = make_response(pdf_bytes)
    out.headers["Content-Type"] = "application/pdf"
    out.headers["Content-Disposition"] = 'inline; filename="resume-updated.pdf"'
    return out


@app.post("/jobs/recommendations")
def job_recommendations():
    try:
        body = request.get_json(silent=True) or {}
        recommendations = fetch_recommendations(
            payload=body,
            adzuna_app_id=ADZUNA_APP_ID,
            adzuna_app_key=ADZUNA_APP_KEY,
            adzuna_country=ADZUNA_COUNTRY,
        )
        return jsonify({"recommendations": recommendations})
    except MissingCredentialsError:
        return jsonify(
            {
                "error": (
                    "Adzuna credentials are missing. Set ADZUNA_APP_ID and "
                    "ADZUNA_APP_KEY."
                )
            }
        ), 500
    except ProviderRequestError as err:
        return jsonify({"error": str(err), "details": err.details}), 502
    except ValueError:
        return jsonify({"error": "Invalid numeric input for page/resultsPerPage"}), 400
    except Exception as err:
        print("JOBS ERROR:", err)
        return jsonify({"error": str(err)}), 500


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5050))
    app.run(host="0.0.0.0", port=port)
