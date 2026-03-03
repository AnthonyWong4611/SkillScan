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
                            "- strengths: 3-6 bullets. Each bullet must be specific (metrics, scope, tech stack, clarity).\n"
                            "- weaknesses: 3-6 bullets. Concrete issues, not generic.\n"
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

    text = strip_fences(response.text or "")
    try:
        return json.loads(text)
    except Exception:
        try:
            return repair_json_with_model(client, text)
        except Exception as err:
            raise ModelOutputError("Invalid model output") from err
