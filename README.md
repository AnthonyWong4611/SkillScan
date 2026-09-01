# team09-SkillScan

Design Document: ./docs/DESIGN.md  
User Manual: [./docs/MANUAL.md](docs/MANUAL.md)

## SkillScan - Final Release installation instructions

### Android
1. Download the APK:
   https://github.com/ucsb-cs184-w26/team09-SkillScan/releases/download/v2.0.0/skillscan_final.apk
2. Open on your Android device
3. Install and launch on device

### iOS
Direct installation is not supported without TestFlight.
You may instead run locally using Expo Go if desired.

## Installation - To run locally
These steps let anyone install and run the final release locally (mobile app + backend).

### Prerequisites
- Node.js 18+
- [pnpm](https://pnpm.io/) (for the Expo app)
- Python 3.10+
- [uv](https://docs.astral.sh/uv/) (for the backend)
- A Google Gemini API key
- A Firebase project (for Auth/Firestore)

### 1) Backend (Flask + Gemini)
```bash
cd resume/backend
uv sync
```

Create `resume/backend/.env`:
```
GEMINI_API_KEY=your_key_here
```

Run the backend:
```bash
cd resume/backend
uv run python server.py
```

The server runs at `http://0.0.0.0:5050` by default.

### 2) Mobile App (Expo)
Install dependencies:
```bash
cd resume
pnpm install
```

Create `resume/.env` with Firebase config and API base URL:
```
EXPO_PUBLIC_FIREBASE_API_KEY=...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...
EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=...
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
EXPO_PUBLIC_FIREBASE_APP_ID=...

# Local backend URL
EXPO_PUBLIC_ANALYZE_API_URL=http://localhost:5050
```

If running on a physical device, use your machine’s LAN IP, e.g.
`EXPO_PUBLIC_ANALYZE_API_URL=http://192.168.1.10:5050`.

If you do not set `EXPO_PUBLIC_ANALYZE_API_URL`, the app uses the hosted backend at `https://skillscan-backend.onrender.com` by default.

Start the app:
```bash
cd resume
pnpm start
```

### 3) Quick Verification
1. Start the backend (`uv run python server.py`).
2. Start the Expo app (`pnpm start`).
3. Open the app in Expo Go or a simulator, upload a resume, and confirm a feedback response is returned.

## Running checks locally

These are the same checks that run in CI. Fix any failures before pushing.

### Frontend (from `resume/`)
```bash
cd resume
pnpm install
pnpm run lint       # ESLint via expo lint
pnpm run typecheck  # TypeScript type-check (tsc --noEmit)
```

### Backend (from `resume/backend/`)
```bash
cd resume/backend
uv sync --dev
uv run ruff check .        # Lint with ruff
uv run pytest tests/ -v    # Smoke tests (no API key needed)
```

## Project Description
This project is a cross-platform mobile application that helps users evaluate and improve their resumes using Gemini feedback. The app allows users to upload a resume in either PDF or image format, after which the resume is analyzed using Google Gemini to generate a structured rating and feedback. The goal is to provide quick, accessible, and actionable resume insights for students and job seekers directly from their mobile devices.

## Platform
React Native (Expo). Mobile-first: the primary platform is mobile; we prefer voice and minimal text input. Heavy in-app resume editing and PDF export are out of scope for this app.

## Backend
The resume analysis API lives in **[\`resume/backend\`](resume/backend)** (Flask + Google Gemini). It exposes `GET /` (health) and `POST /analyze` (upload a resume file). See [resume/backend/README.md](resume/backend/README.md) for setup and run instructions.

## Roles
#### Product Owner - Shiyuan Wang
#### Scrum Master - Fred Zheng
#### Scribe - Fred Zheng

## Team Members
- Shiyuan Wang
- Fred Zheng
- Derrick Lee
- Shashank Bhagwani
- Anthony Wong
- Ayala Wang
- Junjie Liu

## Screenshots
<img width="370" height="750" alt="image" src="https://github.com/user-attachments/assets/ca8f2512-8b84-4db1-9891-c8835c0859e0" />
<img width="365" height="746" alt="image" src="https://github.com/user-attachments/assets/8f42b2a8-6417-40b5-9fb5-cadce6e99dc5" />
<img width="383" height="753" alt="image" src="https://github.com/user-attachments/assets/59834e7b-b7a3-46d1-a92a-489e76c8fe59" />
<img width="379" height="742" alt="image" src="https://github.com/user-attachments/assets/66a25447-7c23-4b24-bfd7-0e343cb9b04b" />
<img width="373" height="763" alt="image" src="https://github.com/user-attachments/assets/e3ae7fc3-7fec-4595-8cb9-8c3e73f81a4c" />
<img width="854" height="1912" alt="image" src="https://github.com/user-attachments/assets/3f9db8eb-542c-4b97-8e5c-3337b67da1fc" />
<img width="397" height="815" alt="image" src="https://github.com/user-attachments/assets/ccfcf1ff-0dc8-4456-accc-48931df15b70" />


## Deployment
- Instructions at https://github.com/ucsb-cs184-w26/team09-SkillScan/releases/tag/v2.0.0
- Apk to test on android: https://github.com/ucsb-cs184-w26/team09-SkillScan/releases/download/v2.0.0/skillscan_final.apk
- For iOS, follow instructions as noted above in release.
