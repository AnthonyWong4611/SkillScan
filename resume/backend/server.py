import json
import os
import re

from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS
from google import genai

from services.job_recommendations import (
    MissingCredentialsError,
    ProviderRequestError,
    fetch_recommendations,
)
from services.literacy_score import compute_literacy_score
from services.resume_analysis import ModelOutputError, analyze_resume
from services.resume_apply_fixes import apply_fixes_request
from services.resume_styled_export import (
    get_generated_pdf_response,
    render_styled_draft_request,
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


def _parse_retry_after_seconds(message: str) -> int | None:
    match = re.search(r"retry in\s+([0-9]+(?:\.[0-9]+)?)s", message, flags=re.IGNORECASE)
    if not match:
        return None
    try:
        return max(1, int(round(float(match.group(1)))))
    except Exception:
        return None


def _quota_error_response(err: Exception):
    message = str(err)
    lowered = message.lower()
    if "resource_exhausted" not in lowered and "quota exceeded" not in lowered:
        return None

    retry_after_seconds = _parse_retry_after_seconds(message)
    payload = {
        "error": "Analysis quota is temporarily exhausted. Please try again shortly.",
        "code": "quota_exhausted",
    }
    if retry_after_seconds is not None:
        payload["retryAfterSeconds"] = retry_after_seconds
    return jsonify(payload), 429


@app.get("/")
def health():
    return """
    <!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>SkillScan Backend</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
            line-height: 1.5;
            margin: 2rem auto;
            max-width: 900px;
            padding: 0 1rem;
            color: #1f2937;
          }
          h1, h2 {
            margin-bottom: 0.5rem;
          }
          ul {
            padding-left: 1.25rem;
          }
          li {
            margin-bottom: 1rem;
          }
          code {
            background: #f3f4f6;
            border-radius: 4px;
            padding: 0.15rem 0.35rem;
          }
          .method {
            font-weight: 700;
            color: #0f766e;
          }
        </style>
      </head>
      <body>
        <h1>SkillScan Backend</h1>
        <p>This backend is running. Available endpoints:</p>
        <ul>
          <li>
            <span class="method">GET</span> <code>/</code><br>
            Shows this endpoint index page.
          </li>
          <li>
            <span class="method">POST</span> <code>/analyze</code><br>
            Accepts a resume file in the <code>file</code> form field, analyzes it, and returns structured resume feedback plus a literacy score.
          </li>
          <li>
            <span class="method">POST</span> <code>/resume/apply-fixes</code><br>
            Applies AI-generated edits to resume content and returns the updated result.
          </li>
          <li>
            <span class="method">GET</span> <code>/resume/generated/&lt;token&gt;.pdf</code><br>
            Downloads a generated PDF for a previously rendered styled resume draft.
          </li>
          <li>
            <span class="method">POST</span> <code>/resume/render-styled-draft</code><br>
            Renders a styled resume draft and prepares a downloadable PDF version.
          </li>
          <li>
            <span class="method">POST</span> <code>/jobs/recommendations</code><br>
            Accepts resume- and search-related JSON input, queries job listings, and returns normalized recommendations.
          </li>
        </ul>
      </body>
    </html>
    """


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
        quota_response = _quota_error_response(err)
        if quota_response is not None:
            return quota_response
        return jsonify({"error": str(err)}), 500


@app.post("/resume/apply-fixes")
def apply_fixes():
    try:
        return apply_fixes_request(
            client=client,
            request=request,
            public_backend_base_url=PUBLIC_BACKEND_BASE_URL,
        )
    except Exception as err:
        print("APPLY_FIXES ERROR:", err)
        return jsonify({"error": str(err)}), 500


@app.get("/resume/generated/<token>.pdf")
def get_generated_pdf(token):
    return get_generated_pdf_response(token)


@app.post("/resume/render-styled-draft")
def render_styled_draft():
    try:
        return render_styled_draft_request(
            request=request,
            public_backend_base_url=PUBLIC_BACKEND_BASE_URL,
        )
    except Exception as err:
        print("RENDER_STYLED_DRAFT ERROR:", err)
        return jsonify({"error": str(err)}), 500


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
