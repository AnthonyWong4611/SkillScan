from google import genai
from google.genai import types
from dotenv import load_dotenv
import os
import json
from format_feedback import parse_gemini_feedback


# Load .env file
load_dotenv()

client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY")
)

# Read PDF as bytes
with open("resumesample.pdf", "rb") as f:
    pdf_bytes = f.read()

response = client.models.generate_content(
    model="gemini-2.5-flash",
    contents=[
        types.Content(
            role="user",
            parts=[
                types.Part(
                    inline_data=types.Blob(data=pdf_bytes, mime_type="application/pdf")
                ),
                types.Part(
                    text=(
                        "You are a senior technical recruiter and hiring manager. "
                        "Review this resume and return STRICT JSON only (no markdown, no extra text).\n\n"
                        "Schema:\n"
                        "{\n"
                        '  "overall_assessment": "string (2-3 sentences)",\n'
                        '  "strengths": ["string", "string", "string", "string", "string"],\n'
                        '  "weaknesses": ["string", "string", "string", "string", "string"],\n'
                        '  "suggestions": ["string", ...],\n'
                        '  "rewritten_bullet": {\n'
                        '    "original": "string",\n'
                        '    "improved": "string"\n'
                        "  }\n"
                        "}\n"
                    )
                ),
            ],
        )
    ],
)

raw = response.text
parsed = parse_gemini_feedback(raw)

# Save for the React Native app
with open("../resume/assets/mockFeedback.json", "w", encoding="utf-8") as f:
    json.dump(parsed, f, indent=2, ensure_ascii=False)

print("Saved Gemini feedback to resume/assets/mockFeedback.json")
