from flask import Flask, request, jsonify
from google import genai
from google.genai import types
import os
from dotenv import load_dotenv
import json

# setup
load_dotenv()

app = Flask(__name__)

GEMINI_KEY = os.environ.get("GEMINI_API_KEY")

if not GEMINI_KEY:
    raise RuntimeError("GEMINI_API_KEY not set")

client = genai.Client(api_key=GEMINI_KEY)

# routes
@app.get("/")
def health():
    return "backend alive"

@app.post("/analyze")
def analyze():
    try:
        if "file" not in request.files:
            return jsonify({"error": "No file provided"}), 400

        uploaded_file = request.files["file"]

        # read bytes
        file_bytes = uploaded_file.read()
        mime_type = uploaded_file.mimetype   # THIS replaces imghdr
        print("Detected mime:", mime_type)

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=[
                types.Content(
                    role="user",
                    parts=[
                        types.Part(
                            inline_data=types.Blob(
                                data=file_bytes,
                                mime_type=mime_type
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
                                '  "rewrite_example": string        \n'
                                "}\n"
                                "\n"
                                "FIELD GUIDANCE:\n"
                                "- score: integer 0-100 (overall resume strength for a general\n"
                                "  software/tech role). Use a strict integer.\n"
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
                                "\n"
                                "If the resume content is unreadable/too blurry, set:\n"
                                '- score: 0, ats_score: 0\n'
                                '- overall: explain it is unreadable\n'
                                "- strengths/weaknesses/improvements: [] (empty arrays)\n"
                                "- rewrite_example: '' (empty string)\n"
                                "\n"
                                "ADDITIONAL REQUIRED KEY (DO NOT REMOVE ANYTHING ABOVE):\n"
                                "- Also include a top-level key named \"parsed_resume\" containing structured extracted data.\n"
                                "- Do NOT score inside parsed_resume; it is extraction only.\n"
                                "- If information is missing, use null/empty.\n"
                                "\n"
                                "parsed_resume JSON SHAPE:\n"
                                "{\n"
                                "  \"contact\": {\"name\": null, \"email\": null, \"phone\": null, \"location\": null, \"links\": []},\n"
                                "  \"summary\": null,\n"
                                "  \"experience\": [\n"
                                "    {\n"
                                "      \"title\": null,\n"
                                "      \"org\": null,\n"
                                "      \"location\": null,\n"
                                "      \"start_date\": {\"year\": null, \"month\": null, \"source\": null},\n"
                                "      \"end_date\": {\"year\": null, \"month\": null, \"source\": null},\n"
                                "      \"is_current\": null,\n"
                                "      \"bullets\": [],\n"
                                "      \"raw_text\": null\n"
                                "    }\n"
                                "  ],\n"
                                "  \"education\": [\n"
                                "    {\n"
                                "      \"school\": null,\n"
                                "      \"degree\": null,\n"
                                "      \"field\": null,\n"
                                "      \"location\": null,\n"
                                "      \"start_date\": {\"year\": null, \"month\": null, \"source\": null},\n"
                                "      \"end_date\": {\"year\": null, \"month\": null, \"source\": null},\n"
                                "      \"gpa\": null,\n"
                                "      \"details\": []\n"
                                "    }\n"
                                "  ],\n"
                                "  \"projects\": [{\"name\": null, \"links\": [], \"bullets\": [], \"tech\": [], \"raw_text\": null}],\n"
                                "  \"skills\": [{\"category\": null, \"skills\": []}],\n"
                                "  \"certifications\": [],\n"
                                "  \"other\": [],\n"
                                "  \"layout_hints\": {\"likely_two_column\": \"unknown\", \"tables_or_textboxes_suspected\": \"unknown\", \"scanned_or_image_pdf\": \"unknown\"},\n"
                                "  \"meta\": {\"parse_confidence\": 0.0, \"warnings\": []}\n"
                                "}\n"
                                "\n"
                                "IMPORTANT:\n"
                                "- You MUST still output the original keys: score, ats_score, overall, strengths, weaknesses, improvements, rewrite_example.\n"
                                "- But the app will ignore those fields; set them conservatively if unsure.\n"
                            )
                        )
                    ]
                )
            ]
        )

        # safer parsing
        text = response.text or ""
        # remove markdown fences if Gemini adds them
        text = text.strip()
        if text.startswith("```"):
            text = text.replace("```json", "").replace("```", "").strip()
        try:
            parsed = json.loads(text)
            return jsonify(parsed)
        except Exception as e:
            print("Parse failed:", text)
            return jsonify({"error": "Invalid model output"})

    except Exception as e:
        print("ERROR:", e)
        return jsonify({"error": str(e)}), 500

# run
if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5050))
    app.run(host="0.0.0.0", port=port)