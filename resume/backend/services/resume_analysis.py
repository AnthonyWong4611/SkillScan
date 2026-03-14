"""Resume analysis service built on Gemini."""

import json
import os
from typing import Any

from google.genai import types


class ModelOutputError(Exception):
    """Raised when model output cannot be parsed into valid JSON."""


DEFAULT_MODEL_CANDIDATES = [
    "gemini-2.5-flash",
    "gemini-2-flash",
    "gemini-2-flash-lite",
]


def strip_fences(text):
    cleaned = (text or "").strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.replace("```json", "").replace("```", "").strip()
    return cleaned


def extract_json_payload(text):
    cleaned = strip_fences(text)
    if not cleaned:
        return ""

    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end != -1 and end > start:
        return cleaned[start : end + 1]
    return cleaned


def _string_list(value: Any) -> list[str]:
    if not isinstance(value, list):
        return []
    return [str(item).strip() for item in value if str(item).strip()]


def _nullable_string(value: Any):
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def _normalize_date(value: Any):
    if not isinstance(value, dict):
        return {"year": None, "month": None, "source": None}
    year = value.get("year")
    month = value.get("month")
    return {
        "year": year if isinstance(year, (int, float)) else None,
        "month": month if isinstance(month, (int, float)) else None,
        "source": _nullable_string(value.get("source")),
    }


def coerce_analysis_payload(payload: Any):
    if not isinstance(payload, dict):
        payload = {}

    parsed_resume = payload.get("parsed_resume")
    if not isinstance(parsed_resume, dict):
        parsed_resume = {}

    contact = parsed_resume.get("contact")
    if not isinstance(contact, dict):
        contact = {}

    def normalize_experience_item(item: Any):
        if not isinstance(item, dict):
            item = {}
        return {
            "title": _nullable_string(item.get("title")),
            "org": _nullable_string(item.get("org")),
            "location": _nullable_string(item.get("location")),
            "start_date": _normalize_date(item.get("start_date")),
            "end_date": _normalize_date(item.get("end_date")),
            "is_current": item.get("is_current") if isinstance(item.get("is_current"), bool) else None,
            "bullets": _string_list(item.get("bullets")),
            "raw_text": _nullable_string(item.get("raw_text")),
        }

    def normalize_education_item(item: Any):
        if not isinstance(item, dict):
            item = {}
        return {
            "school": _nullable_string(item.get("school")),
            "degree": _nullable_string(item.get("degree")),
            "field": _nullable_string(item.get("field")),
            "location": _nullable_string(item.get("location")),
            "start_date": _normalize_date(item.get("start_date")),
            "end_date": _normalize_date(item.get("end_date")),
            "gpa": _nullable_string(item.get("gpa")),
            "details": _string_list(item.get("details")),
        }

    def normalize_project_item(item: Any):
        if not isinstance(item, dict):
            item = {}
        return {
            "name": _nullable_string(item.get("name")),
            "links": _string_list(item.get("links")),
            "bullets": _string_list(item.get("bullets")),
            "tech": _string_list(item.get("tech")),
            "raw_text": _nullable_string(item.get("raw_text")),
        }

    def normalize_skill_item(item: Any):
        if not isinstance(item, dict):
            item = {}
        return {
            "category": _nullable_string(item.get("category")),
            "skills": _string_list(item.get("skills")),
        }

    layout_hints = parsed_resume.get("layout_hints")
    if not isinstance(layout_hints, dict):
        layout_hints = {}

    meta = parsed_resume.get("meta")
    if not isinstance(meta, dict):
        meta = {}

    def normalize_score(value: Any):
        if isinstance(value, (int, float)):
            return max(0, min(100, int(round(value))))
        return 0

    parse_confidence = meta.get("parse_confidence")
    if not isinstance(parse_confidence, (int, float)):
        parse_confidence = 0.0

    return {
        "score": normalize_score(payload.get("score")),
        "ats_score": normalize_score(payload.get("ats_score")),
        "overall": _nullable_string(payload.get("overall")) or "",
        "strengths": _string_list(payload.get("strengths")),
        "weaknesses": _string_list(payload.get("weaknesses")),
        "improvements": _string_list(payload.get("improvements")),
        "rewrite_example": _nullable_string(payload.get("rewrite_example")) or "",
        "target_roles": _string_list(payload.get("target_roles")),
        "role_domain": _nullable_string(payload.get("role_domain")) or "",
        "role_keywords": _string_list(payload.get("role_keywords")),
        "parsed_resume": {
            "contact": {
                "name": _nullable_string(contact.get("name")),
                "email": _nullable_string(contact.get("email")),
                "phone": _nullable_string(contact.get("phone")),
                "location": _nullable_string(contact.get("location")),
                "links": _string_list(contact.get("links")),
            },
            "summary": _nullable_string(parsed_resume.get("summary")),
            "experience": [
                normalize_experience_item(item)
                for item in parsed_resume.get("experience", [])
                if isinstance(parsed_resume.get("experience", []), list)
            ],
            "education": [
                normalize_education_item(item)
                for item in parsed_resume.get("education", [])
                if isinstance(parsed_resume.get("education", []), list)
            ],
            "projects": [
                normalize_project_item(item)
                for item in parsed_resume.get("projects", [])
                if isinstance(parsed_resume.get("projects", []), list)
            ],
            "skills": [
                normalize_skill_item(item)
                for item in parsed_resume.get("skills", [])
                if isinstance(parsed_resume.get("skills", []), list)
            ],
            "certifications": _string_list(parsed_resume.get("certifications")),
            "other": _string_list(parsed_resume.get("other")),
            "layout_hints": {
                "likely_two_column": str(layout_hints.get("likely_two_column") or "unknown"),
                "tables_or_textboxes_suspected": str(
                    layout_hints.get("tables_or_textboxes_suspected") or "unknown"
                ),
                "scanned_or_image_pdf": str(
                    layout_hints.get("scanned_or_image_pdf") or "unknown"
                ),
            },
            "meta": {
                "parse_confidence": max(0.0, min(1.0, float(parse_confidence))),
                "warnings": _string_list(meta.get("warnings")),
            },
        },
    }


def build_unreadable_fallback(warning: str = "Model output could not be parsed reliably."):
    return coerce_analysis_payload(
        {
            "score": 0,
            "ats_score": 0,
            "overall": "The resume could not be analyzed reliably from this upload. Try a clearer file or a PDF export if available.",
            "strengths": [],
            "weaknesses": ["Analysis confidence is low for this upload."],
            "improvements": [
                "Upload a clearer resume file or export the document as a PDF before analyzing again."
            ],
            "rewrite_example": "",
            "target_roles": [],
            "role_domain": "",
            "role_keywords": [],
            "parsed_resume": {
                "contact": {
                    "name": None,
                    "email": None,
                    "phone": None,
                    "location": None,
                    "links": [],
                },
                "summary": None,
                "experience": [],
                "education": [],
                "projects": [],
                "skills": [],
                "certifications": [],
                "other": [],
                "layout_hints": {
                    "likely_two_column": "unknown",
                    "tables_or_textboxes_suspected": "unknown",
                    "scanned_or_image_pdf": "unknown",
                },
                "meta": {
                    "parse_confidence": 0.0,
                    "warnings": [warning],
                },
            },
        }
    )


def _get_model_candidates():
    configured = os.environ.get("GEMINI_MODEL_FALLBACKS", "").strip()
    if configured:
        candidates = [item.strip() for item in configured.split(",") if item.strip()]
        if candidates:
            return candidates
    return DEFAULT_MODEL_CANDIDATES


def is_quota_error(err: Exception):
    message = str(err).lower()
    return "resource_exhausted" in message or "quota exceeded" in message


def generate_content_with_fallback(client, *, contents, config=None):
    last_error = None
    for model_name in _get_model_candidates():
        try:
            return client.models.generate_content(
                model=model_name,
                contents=contents,
                config=config,
            )
        except Exception as err:
            last_error = err
            if not is_quota_error(err):
                raise
            print(f"Model quota hit for {model_name}, trying fallback.")
            continue
    if last_error:
        raise last_error
    raise RuntimeError("No Gemini models configured")


def repair_json_with_model(client, bad_json_text):
    repair = generate_content_with_fallback(
        client,
        contents=(
            "Convert the following into strictly valid JSON.\n"
            "Requirements:\n"
            "- Return ONLY raw JSON.\n"
            "- Preserve all fields and intent.\n"
            "- Escape any inner quotes inside string values.\n"
            "- Do not add markdown/code fences.\n\n"
            f"{bad_json_text}"
        ),
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            temperature=0,
        ),
    )
    repaired_text = extract_json_payload(repair.text or "")
    return json.loads(repaired_text)


def analyze_resume(client, file_bytes, mime_type):
    response = generate_content_with_fallback(
        client,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            temperature=0,
        ),
        contents=[
            types.Content(
                role="user",
                parts=[
                    types.Part(
                        inline_data=types.Blob(
                            data=file_bytes,
                            mime_type=mime_type,
                        )
                    ),
                    types.Part(
                        text=(
                            "You are a senior technical recruiter and ATS expert.\n"
                            "You will be given a resume as a PDF or image.\n"
                            "\n"
                            "CRITICAL OUTPUT RULES:\n"
                            "- Return ONLY raw JSON. No markdown, no code fences.\n"
                            "- The JSON MUST parse with json.loads.\n"
                            "- Always include EVERY required key below, even if empty.\n"
                            "- Do not use unescaped double quotes inside string values.\n"
                            "- Use concise, actionable language.\n"
                            "\n"
                            "REQUIRED JSON SHAPE:\n"
                            "{\n"
                            '  \"score\": number,\n'
                            '  \"ats_score\": number,\n'
                            '  \"overall\": string,\n'
                            '  \"strengths\": string[],\n'
                            '  \"weaknesses\": string[],\n'
                            '  \"improvements\": string[],\n'
                            '  \"rewrite_example\": string,\n'
                            '  \"target_roles\": string[],\n'
                            '  \"role_domain\": string,\n'
                            '  \"role_keywords\": string[],\n'
                            '  \"parsed_resume\": {\n'
                            '    \"contact\": {\n'
                            '      \"name\": string|null,\n'
                            '      \"email\": string|null,\n'
                            '      \"phone\": string|null,\n'
                            '      \"location\": string|null,\n'
                            '      \"links\": string[]\n'
                            '    },\n'
                            '    \"summary\": string|null,\n'
                            '    \"experience\": [\n'
                            '      {\n'
                            '        \"title\": string|null,\n'
                            '        \"org\": string|null,\n'
                            '        \"location\": string|null,\n'
                            '        \"start_date\": {\"year\": number|null, \"month\": number|null, \"source\": string|null},\n'
                            '        \"end_date\": {\"year\": number|null, \"month\": number|null, \"source\": string|null},\n'
                            '        \"is_current\": boolean|null,\n'
                            '        \"bullets\": string[],\n'
                            '        \"raw_text\": string|null\n'
                            '      }\n'
                            '    ],\n'
                            '    \"education\": [\n'
                            '      {\n'
                            '        \"school\": string|null,\n'
                            '        \"degree\": string|null,\n'
                            '        \"field\": string|null,\n'
                            '        \"location\": string|null,\n'
                            '        \"start_date\": {\"year\": number|null, \"month\": number|null, \"source\": string|null},\n'
                            '        \"end_date\": {\"year\": number|null, \"month\": number|null, \"source\": string|null},\n'
                            '        \"gpa\": string|null,\n'
                            '        \"details\": string[]\n'
                            '      }\n'
                            '    ],\n'
                            '    \"projects\": [\n'
                            '      {\n'
                            '        \"name\": string|null,\n'
                            '        \"links\": string[],\n'
                            '        \"bullets\": string[],\n'
                            '        \"tech\": string[],\n'
                            '        \"raw_text\": string|null\n'
                            '      }\n'
                            '    ],\n'
                            '    \"skills\": [\n'
                            '      {\"category\": string|null, \"skills\": string[]}\n'
                            '    ],\n'
                            '    \"certifications\": string[],\n'
                            '    \"other\": string[],\n'
                            '    \"layout_hints\": {\n'
                            '      \"likely_two_column\": \"yes\"|\"no\"|\"unknown\",\n'
                            '      \"tables_or_textboxes_suspected\": \"yes\"|\"no\"|\"unknown\",\n'
                            '      \"scanned_or_image_pdf\": \"yes\"|\"no\"|\"unknown\"\n'
                            '    },\n'
                            '    \"meta\": {\n'
                            '      \"parse_confidence\": number,\n'
                            '      \"warnings\": string[]\n'
                            '    }\n'
                            '  }\n'
                            "}\n"
                            "\n"
                            "FIELD GUIDANCE:\n"
                            "- score: integer 0-100 (overall resume strength for the candidate's most relevant track). Use a strict integer.\n"
                            "- ats_score: integer 0-100 (ATS readability: structure, headings, no complex formatting, keyword presence). Strict integer.\n"
                            "- overall: 2-4 sentences summarizing resume quality, clarity, impact, and ATS readability.\n"
                            "- strengths: 3 bullets. Each bullet must be specific (metrics, scope, tech stack, clarity). Keep each bullet short and concise, less than 1 sentence\n"
                            "- weaknesses: 3 bullets. Concrete issues, not generic. Keep each bullet short and concise, less than 1 sentence\n"
                            "- improvements: 5-8 bullets. Each bullet is a next action the candidate can do today.\n"
                            "- rewrite_example: Provide ONE rewritten bullet. Format exactly: 'Before: ...\\nAfter: ...'\n"
                            "- target_roles: 3-5 realistic roles based on THIS resume. Do not force software roles unless supported.\n"
                            "- role_domain: short category label (e.g., research, education, operations, healthcare, business).\n"
                            "- role_keywords: 5-10 concise job-search keywords reflecting domain, skills, and seniority.\n"
                            "\n"
                            "- parsed_resume: Structured extraction only. Do NOT put scoring inside parsed_resume.\n"
                            "  Use null/empty when missing. Keep strings concise, taken directly from the resume when possible.\n"
                            "\n"
                            "  parsed_resume.contact:\n"
                            "  - name/email/phone/location: string or null. Use null if not present.\n"
                            "  - links: array of URLs (LinkedIn, GitHub, portfolio). Empty array if none.\n"
                            "\n"
                            "  parsed_resume.summary:\n"
                            "  - summary: the candidate summary/objective section as a single string, or null.\n"
                            "\n"
                            "  parsed_resume.experience[]:\n"
                            "  - title/org/location: string|null.\n"
                            "  - start_date/end_date: year (4-digit) and month (1-12) if available; else null.\n"
                            "  - start_date.source/end_date.source: exact text snippet used to infer the date (e.g., 'Jun 2023').\n"
                            "  - is_current: true if role is marked Present/Current; false if ended; null if unclear.\n"
                            "  - bullets: bullet strings as written (light cleanup ok). Empty array if none.\n"
                            "  - raw_text: the raw block of text for that experience entry, or null.\n"
                            "\n"
                            "  parsed_resume.education[]:\n"
                            "  - school/degree/field/location: string|null.\n"
                            "  - start_date/end_date: same rules as experience dates.\n"
                            "  - gpa: string|null (keep original formatting like '3.7/4.0').\n"
                            "  - details: array for honors, coursework, activities. Empty array if none.\n"
                            "\n"
                            "  parsed_resume.projects[]:\n"
                            "  - name: project name or null.\n"
                            "  - links: URLs associated with the project. Empty array if none.\n"
                            "  - bullets: project bullet points. Empty array if none.\n"
                            "  - tech: technologies explicitly used (e.g., 'React Native', 'Firebase'). Empty array if none.\n"
                            "  - raw_text: raw text block for that project, or null.\n"
                            "\n"
                            "  parsed_resume.skills[]:\n"
                            "  - category: skill category label (e.g., 'Languages', 'Frameworks') or null.\n"
                            "  - skills: list of skill tokens/phrases. Empty array if none.\n"
                            "\n"
                            "  parsed_resume.certifications:\n"
                            "  - list of certifications/licenses as strings. Empty array if none.\n"
                            "\n"
                            "  parsed_resume.other:\n"
                            "  - list of other notable sections/items not captured above (awards, publications, volunteer). Empty if none.\n"
                            "\n"
                            "  parsed_resume.layout_hints:\n"
                            "  - likely_two_column: 'yes' if layout appears 2-column; 'no' if 1-column; 'unknown' if unsure.\n"
                            "  - tables_or_textboxes_suspected: 'yes' if tables/textboxes likely; else 'no'/'unknown'.\n"
                            "  - scanned_or_image_pdf: 'yes' if looks scanned/image; else 'no'/'unknown'.\n"
                            "\n"
                            "  parsed_resume.meta:\n"
                            "  - parse_confidence: number 0.0-1.0 indicating extraction confidence.\n"
                            "  - warnings: list of extraction warnings (e.g., 'Dates ambiguous', 'Text appears scanned'). Empty if none.\n"
                            "\n"
                            "If the resume content is unreadable/too blurry, set:\n"
                            "- score: 0, ats_score: 0\n"
                            "- overall: explain it is unreadable\n"
                            "- strengths/weaknesses/improvements: []\n"
                            "- rewrite_example: ''\n"
                            "- target_roles: []\n"
                            "- role_domain: ''\n"
                            "- role_keywords: []\n"
                            "- parsed_resume: still include the object with all keys, but prefer null/empty and set meta.parse_confidence to 0.0.\n"
                        )
                    ),
                ],
            )
        ],
    )

    text = extract_json_payload(response.text or "")
    try:
        return coerce_analysis_payload(json.loads(text))
    except Exception:
        try:
            return coerce_analysis_payload(repair_json_with_model(client, text))
        except Exception:
            return build_unreadable_fallback()
