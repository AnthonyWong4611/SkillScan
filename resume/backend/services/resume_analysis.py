"""Resume analysis service built on Gemini."""

import json

from google.genai import types


class ModelOutputError(Exception):
    """Raised when model output cannot be parsed into valid JSON."""


def strip_fences(text):
    cleaned = (text or "").strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.replace("```json", "").replace("```", "").strip()
    return cleaned


def repair_json_with_model(client, bad_json_text):
    repair = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=(
            "Convert the following into strictly valid JSON.\n"
            "Requirements:\n"
            "- Return ONLY raw JSON.\n"
            "- Preserve all fields and intent.\n"
            "- Escape any inner quotes inside string values.\n"
            "- Do not add markdown/code fences.\n\n"
            f"{bad_json_text}"
        ),
    )
    repaired_text = strip_fences(repair.text or "")
    return json.loads(repaired_text)


def analyze_resume(client, file_bytes, mime_type):
    response = client.models.generate_content(
        model="gemini-2.5-flash",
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
                            '  "score": number,                 \n'
                            '  "ats_score": number,             \n'
                            '  "overall": string,               \n'
                            '  "strengths": string[],           \n'
                            '  "weaknesses": string[],          \n'
                            '  "improvements": string[],        \n'
                            '  "rewrite_example": string,       \n'
                            '  "target_roles": string[],        \n'
                            '  "role_domain": string,           \n'
                            '  "role_keywords": string[]        \n'
                            "}\n"
                            "\n"
                            "FIELD GUIDANCE:\n"
                            "- score: integer 0-100 (overall resume strength for the\n"
                            "  candidate's most relevant career track). Use a strict integer.\n"
                            "- ats_score: integer 0-100 (ATS readability). How well the\n"
                            "  resume will parse and rank in typical Applicant Tracking\n"
                            "  Systems: structure, clear headings, no complex formatting,\n"
                            "  keyword presence, scannability. Use a strict integer.\n"
                            "- overall: 2-4 sentences summarizing the resume quality,\n"
                            "  clarity, impact, and ATS readability.\n"
                            "- strengths: 3-6 bullets. Each bullet should mention a\n"
                            "  specific positive (metrics, scope, tech stack, clarity).\n"
                            "- weaknesses: 3-6 bullets. Each bullet should be concrete,\n"
                            "  not generic (e.g., 'Missing measurable impact on projects').\n"
                            "- improvements: 5-8 bullets. Each bullet should be a\n"
                            "  next action the candidate can do today.\n"
                            "- rewrite_example: Provide ONE rewritten bullet demonstrating\n"
                            "  better impact. Format:\n"
                            "  'Before: ...\\nAfter: ...'\n"
                            "- target_roles: 3-5 realistic roles for THIS candidate's actual background.\n"
                            "  Do not force software/tech roles unless the resume supports it.\n"
                            "- role_domain: short category label (e.g. research, education,\n"
                            "  operations, ministry, healthcare, business).\n"
                            "- role_keywords: 5-10 concise job-search keywords reflecting this\n"
                            "  candidate's domain, skills, and seniority.\n"
                            "\n"
                            "If the resume content is unreadable/too blurry, set:\n"
                            '- score: 0, ats_score: 0\n'
                            '- overall: explain it is unreadable\n'
                            "- strengths/weaknesses/improvements: [] (empty arrays)\n"
                            "- rewrite_example: '' (empty string)\n"
                            "\n"
                            # "ADDITIONAL REQUIRED KEY (DO NOT REMOVE ANYTHING ABOVE):\n"
                            # '- Also include a top-level key named "parsed_resume" containing structured extracted data.\n'
                            # "- Do NOT score inside parsed_resume; it is extraction only.\n"
                            # "- If information is missing, use null/empty.\n"
                            # "\n"
                            # "parsed_resume JSON SHAPE:\n"
                            # "{\n"
                            # '  "contact": {"name": null, "email": null, "phone": null, "location": null, "links": []},\n'
                            # '  "summary": null,\n'
                            # '  "experience": [\n'
                            # "    {\n"
                            # '      "title": null,\n'
                            # '      "org": null,\n'
                            # '      "location": null,\n'
                            # '      "start_date": {"year": null, "month": null, "source": null},\n'
                            # '      "end_date": {"year": null, "month": null, "source": null},\n'
                            # '      "is_current": null,\n'
                            # '      "bullets": [],\n'
                            # '      "raw_text": null\n'
                            # "    }\n"
                            # "  ],\n"
                            # '  "education": [\n'
                            # "    {\n"
                            # '      "school": null,\n'
                            # '      "degree": null,\n'
                            # '      "field": null,\n'
                            # '      "location": null,\n'
                            # '      "start_date": {"year": null, "month": null, "source": null},\n'
                            # '      "end_date": {"year": null, "month": null, "source": null},\n'
                            # '      "gpa": null,\n'
                            # '      "details": []\n'
                            # "    }\n"
                            # "  ],\n"
                            # '  "projects": [{"name": null, "links": [], "bullets": [], "tech": [], "raw_text": null}],\n'
                            # '  "skills": [{"category": null, "skills": []}],\n'
                            # '  "certifications": [],\n'
                            # '  "other": [],\n'
                            # '  "layout_hints": {"likely_two_column": "unknown", "tables_or_textboxes_suspected": "unknown", "scanned_or_image_pdf": "unknown"},\n'
                            # '  "meta": {"parse_confidence": 0.0, "warnings": []}\n'
                            # "}\n"
                            # "\n"
                            # "IMPORTANT:\n"
                            # "- You MUST still output the original keys: score, ats_score, overall, strengths, weaknesses, improvements, rewrite_example.\n"
                            # "- But the app will ignore those fields; set them conservatively if unsure.\n"
                            # "- target_roles: []\n"
                            # "- role_domain: ''\n"
                            # "- role_keywords: []\n"
                        )
                    ),
                ],
            )
        ],
    )

    text = strip_fences(response.text or "")
    print("text:", text)
    try:
        return json.loads(text)
    except Exception:
        try:
            return repair_json_with_model(client, text)
        except Exception as err:
            raise ModelOutputError("Invalid model output") from err
