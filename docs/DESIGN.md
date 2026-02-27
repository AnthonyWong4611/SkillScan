# SkillScan Design Document

Status: Draft (started 2026-02-27)

## 1. System Architecture (Overview)

```mermaid
flowchart LR
  User(("User"))
  App["Mobile App (Expo React Native)"]
  Auth["Firebase Auth"]
  API["Backend API (Flask)"]
  Gemini["Google Gemini API"]
  Adzuna["Adzuna Jobs API"]

  User --> App
  App -->|Sign in| Auth
  App -->|Upload PDF or image| API
  API -->|Analyze resume| Gemini
  API -->|Job recommendations optional| Adzuna
  API -->|Feedback JSON| App
```

**Explanation**
- The mobile app handles user interaction, upload, and presentation of feedback.
- Users sign in with Firebase Auth from the app.
- The app sends resume files (PDF or image) to the Flask API (`/analyze`).
- The backend calls Google Gemini to generate structured feedback (score, strengths, weaknesses, improvements) and returns JSON to the app.
- The backend can also call the Adzuna Jobs API to return job recommendations.

## 2. Important Team Decisions (with Meeting References)

- **2026-01-29 (Lecture 8):** Focused on completing the core upload and feedback flow, including creating the user page, upload page, and feedback UI. See `team/sprint01/lec08.md`.
- **2026-02-10 (Lecture 11):** Decided to implement a light/dark theme and improve the visual feedback/response screen, plus logo work. See `team/sprint01/lec11.md`.
- **2026-02-17 (Retro 03):** Agreed to improve coordination by assigning 1-2 issues per member per week and to communicate active work earlier to prevent conflicts. See `team/retrospectives/RETRO_03.md`.

## 3. UX Considerations (Beginning)

### Goals
- Keep the upload experience fast and obvious for first-time users.
- Minimize typing and keep the UI mobile-first.
- Present feedback in a clear, skimmable format that encourages iteration.

### Primary Task/User Flow (High Level)
1. Open app and sign in.
2. Choose upload method: PDF upload, photo capture, or library selection.
3. Confirm file preview and submit for analysis.
4. Wait for analysis and view feedback report.
5. Optionally explore job recommendations.
6. Iterate by re-uploading an improved resume.

Reference on user flows (for later expansion): https://careerfoundry.com/en/blog/ux-design/what-are-user-flows/
