from google import genai
from google.genai import types
from dotenv import load_dotenv
import os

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
                    inline_data=types.Blob(
                        data=pdf_bytes,
                        mime_type="application/pdf"
                    )
                ),
                types.Part(
                    text=(
                        "You are a senior technical recruiter and hiring manager. "
                        "Review this resume and give structured feedback.\n\n"
                        "Return:\n"
                        "1. A brief overall assessment (2 to 3 sentences)\n"
                        "2. 5 specific strengths\n"
                        "3. 5 specific weaknesses or gaps\n"
                        "4. Concrete improvement suggestions (bullet points)\n"
                        "5. One rewritten example bullet point that would be stronger\n\n"
                        "Be honest, concise, and practical."
                    )
                )
            ]
        )
    ]
)

print(response.text)