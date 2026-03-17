# SkillScan Design Document

Status: Updated for current implementation

## 1. System Architecture

```mermaid
flowchart LR
  User(("User"))
  App["Mobile App (Expo React Native)"]
  Auth["Firebase Auth"]
  Firestore["Firebase Firestore"]
  API["Backend API (Flask)"]
  Gemini["Google Gemini API"]
  Adzuna["Adzuna Jobs API"]

  User --> App
  App -->|Sign in / register| Auth
  App -->|Profile + saved resumes| Firestore
  App -->|Upload PDF or image| API
  API -->|Analyze resume| Gemini
  API -->|Job recommendations| Adzuna
  API -->|Feedback JSON| App
  App -->|Save analysis history| Firestore
```

**Explanation**

- The mobile app is built with Expo Router and React Native.
- Users authenticate with Firebase Auth.
- User profiles and saved resume analyses are stored in Firestore.
- The app uploads a selected PDF or image to the Flask backend at `POST /analyze`.
- The backend sends the file to Google Gemini for structured resume analysis.
- The backend computes a literacy / ATS-style score before returning feedback JSON.
- After analysis, the app also requests job recommendations from `POST /jobs/recommendations`.
- The app saves the analysis result and any returned job recommendations to Firestore for later viewing in **My Resumes** and **Recommended Jobs**.

## 2. Important Team Decisions

- **2026-01-29 (Lecture 8):** The team focused on the core upload, profile, and feedback flow. See `team/sprint01/lec08.md`.
- **2026-02-10 (Lecture 11):** The team decided to implement theming and improve the feedback UI and visual identity. See `team/sprint01/lec11.md`.
- **2026-02-17 (Retro 03):** The team agreed to improve ownership and communication to reduce merge conflicts and duplicate work. See `team/retrospectives/RETRO_03.md`.

## 3. UX Considerations

### Goals

- Keep the first-time upload flow obvious and fast.
- Minimize typing and support mobile-first use.
- Present resume feedback in a skimmable, action-oriented layout.
- Preserve useful history so users can revisit older analyses and job matches.

### Primary User Flow

1. Open the app and sign in or register.
2. Go to **Scan** and choose a resume from camera, file picker, or recent photo tiles.
3. Preview the selected file and start analysis.
4. Wait on the loading screen while the app uploads the file and requests AI analysis.
5. Review feedback on the **Feedback** screen, including score, priority actions, strengths, weaknesses, and job matches.
6. Revisit saved results in **Activity**, **My Resumes**, and **Recommended Jobs**.
7. Optionally open **Personal Info** from **Profile** or toggle the app theme.

## 4. Current Screen Model

- **Activity:** Dashboard for the latest resume summary
- **My Resumes:** Saved analysis history
- **Scan:** Resume upload and scan entry point
- **Recommended Jobs:** Saved job recommendations grouped by resume
- **Profile:** Account summary, personal info navigation, theme toggle, and sign out
- **Feedback:** Detailed output for a resume analysis
- **LoadingScreen:** Interim analysis state while backend requests are running
- **Personal Info:** Editable username, email, and password

## 5. Backend Responsibilities

- Accept resume uploads through `POST /analyze`
- Parse model output into structured feedback
- Compute and attach a literacy score
- Return quota and server errors in a user-readable format
- Provide job recommendations through `POST /jobs/recommendations`
- Expose additional resume-editing endpoints that exist on the backend, even if they are not the primary mobile flow today

## 6. Persistence Model

- **Firebase Auth:** Account authentication
- **Firestore `users` collection:** User profile metadata
- **Firestore `users/{uid}/resumes` subcollection:** Saved resume analyses, scores, hashes, and job recommendations
- **AsyncStorage:** Theme override and last-feedback client cache
