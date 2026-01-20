# ResumeAI – Gemini Resume Feedback Runner

This script sends a PDF resume to Google Gemini and returns structured, recruiter-style feedback directly in the terminal.

---

## Requirements

- Python 3.10+
- pip
- A Google Gemini API key

---

## Setup Instructions

### 1. Clone the repository

git clone https://github.com/ucsb-cs184-w26/team09-ResumeAI.git

### 2. Navigate to the Gemini script directory

cd team09-ResumeAI/send-to-gemini

### 3. Install dependencies

pip install google-genai python-dotenv

### 4. Create a .env file inside the send-to-gemini folder

The .env file will contain: GEMINI_API_KEY=YOUR_API_KEY_HERE

### 5. Run the script

python3 test-gemini.py