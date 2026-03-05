# SkillScan User Manual

## Product Purpose

SkillScan is a cross-platform mobile application that helps you evaluate and improve your resume using AI-powered feedback. You can upload your resume as a PDF or image, and the app uses Google Gemini to generate a structured score and actionable suggestions. The goal is to give you quick, accessible resume insights directly from your phone—without waiting for career counselors or paying for review services.

## Intended User Audience

SkillScan is designed for:

- **College students** preparing for internships or full-time roles
- **Recent graduates** entering the job market
- **Career changers** updating their resumes
- **Job seekers** who want to strengthen their existing resumes

---

## App Overview

SkillScan is a mobile-first app (React Native / Expo) with three main tabs:

| Tab        | Purpose                                                                 |
|-----------|-------------------------------------------------------------------------|
| **Resume** | Home dashboard: greeting, last resume score, ATS readability, and priority actions. Empty state prompts you to upload a resume. |
| **Scan**   | Upload and scan a resume (PDF or image), then start analysis.           |
| **Profile**| Account info, settings, theme, and sign out.                            |

You must **sign in** to use the app. After analysis, feedback is shown on a dedicated feedback screen and the last result is summarized on the Resume tab.

---

## Feature Sections

*(Sections below are structured for future step-by-step instructions and screenshots.)*

### 1. Getting Started and Installation

**What you need**

- **Android:** Download the APK from the [SkillScan releases](https://github.com/ucsb-cs184-w26/team09-SkillScan/releases) (e.g. `skillscan_mvp.apk`), open it on your device, and install. No app store required.
- **iOS:** Direct install is not supported without TestFlight. You can run the app locally using Expo Go if you have the project and dependencies set up.
- **Run locally (any platform):** You need Node.js 18+, pnpm, Python 3.10+, uv, a Google Gemini API key, and a Firebase project (for Auth and Firestore). See the project [README](../README.md) for backend (Flask) and Expo app setup, env vars, and how to point the app at your local backend.

**First launch**

- Open the app. If you are not signed in, you will be taken to the **Login** screen. Use **Register** to create an account, then sign in with email and password.

---

### 2. Sign In and Account

**Login**

- On the Login screen, enter your **email** and **password**, then tap the login button. If credentials are valid, you are redirected to the **Scan** tab. If you do not have an account, use the link to go to **Register**.

**Register**

- On the Register screen, enter **email**, **password**, and **confirm password**. Passwords must match. A username is derived from your email (the part before `@`). After successful registration you are signed in and taken to the app (Scan tab). Your profile is stored in Firebase (Auth + Firestore).

**After sign-in**

- Your username and display name are used on the Resume tab (“Hello, …”) and in the Profile tab. Profile data is loaded from Firestore when available.

---

### 3. Uploading Your Resume

**Where to upload**

- Go to the **Scan** tab. You will see “Scan Resume” and options to add a file.

**Ways to add a resume**

1. **Upload & Scan Resume** — Primary button to pick a file (document picker). Use this for PDFs or images from the device.
2. **Library** — Choose a photo from your device’s image library (e.g. a photo of your resume).
3. **Camera** — Take a new photo of your resume.
4. **PDF / File** — Another way to open the document picker for PDF or image files.

**Allowed formats and size**

- **Formats:** PDF or image (JPEG, PNG, WebP). Other types (e.g. HEIC for images) may be supported depending on platform.
- **Maximum file size:** 10 MB. Larger files will show an error.

**After selecting a file**

- The selected file is shown in a “Selected File” card. For images, a preview is displayed. You can **Clear** to choose a different file or **Analyze** to start the scan. Tapping **Analyze** takes you to the **Loading** screen while the app uploads the resume and calls the backend for AI analysis.

**Note:** “Import from LinkedIn” may appear in the UI but is not implemented in the current version.

---

### 4. Viewing Your Feedback

**Loading screen**

- After you tap **Analyze**, a loading screen appears while the app uploads the file and the backend runs Gemini analysis. You may see steps such as “Uploading resume…”, “Analyzing keywords & ATS…”, and “Almost there…”. When analysis finishes, you are taken to the **Feedback** screen.

**Feedback screen**

- **Resume strength / score** — Overall score (e.g. 0–100) summarizing resume quality.
- **ATS readability** — A percentage indicating how well your resume is likely to parse in applicant tracking systems.
- **Priority actions** — A list of suggested improvements built from weaknesses and improvements returned by the AI. Each item has a title and description; you can expand “See more” for details. Types of suggestions may be indicated with icons (e.g. warning, bulb, create).
- **View All** — From the Resume tab, “View All” (when you have a prior result) opens the full Feedback screen with the same data.
- **Apply fixes** — If the backend supports it, the Feedback screen may offer an option to apply suggested fixes (e.g. rewritten bullet). This calls the backend and may return an updated version for you to review or use elsewhere.
- **Job recommendations** — If enabled, the Feedback screen or a linked flow can show job recommendations based on your resume (from the backend jobs API).

**Resume tab (dashboard)**

- After at least one successful analysis, the **Resume** tab shows a summary of the **last** feedback: score, “Fixes Applied” (or similar) count, ATS readability percentage, and a short list of **Priority Actions**. Tapping a priority action or “View All” opens the full Feedback screen. If you have no feedback yet, the Resume tab shows an empty state with a button to go to the Scan tab and upload a resume.

---

### 5. Job Recommendations (Optional)

- If the backend and your app build include job recommendations, they appear after analysis (e.g. on the Feedback screen or via a dedicated section). Recommendations are powered by the backend (e.g. Adzuna Jobs API). Use them to find roles that match your resume. Exact steps and layout may vary by version; this section can be updated with step-by-step instructions and screenshots when the feature is finalized.

---

### 6. Profile and Settings

**Where to find it**

- Open the **Profile** tab (third tab). You see your avatar (initial), display name, username (e.g. `@username`), and a “Pro Plan” badge.

**Account section**

- **Personal Info** — Opens the Personal Info / profile screen where you can view or edit your profile details.
- **Career Goals** — Placeholder for future career-goal settings.

**Activity section**

- **Resume History** — Opens the Resume History screen where you can see past analyses (and optionally compare versions), depending on implementation.

**Settings section**

- **Notifications** — Toggle to enable or disable notifications (behavior may depend on implementation).
- **Privacy & Data** — Placeholder for privacy and data settings.

**Theme section**

- **Light / Dark Mode** — Toggle to switch between light and dark app theme. The choice is saved and applied across the app.

**Sign out**

- At the bottom of the Profile tab, **Sign Out** logs you out of Firebase Auth and returns you to the **Login** screen.

---

### 7. Theme and Appearance

- The app supports **light** and **dark** themes. Change the theme in **Profile** → **Light / Dark Mode**. The toggle uses the current theme colors and saves your preference so it persists on next launch.

---

### 8. Resume History

- From **Profile** → **Resume History** you can open a list (or grid) of past resume analyses. Depending on the version, you may see dates, scores, and options to view details or compare versions. Step-by-step instructions and screenshots can be added here once the feature is fully implemented.

---

## Technical Notes (for reference)

- **Backend:** The app talks to a Flask backend that uses the Google Gemini API for resume analysis and may use a jobs API for recommendations. Default hosted backend: `https://skillscan-backend.azurewebsites.net` (with a fallback). For local development, set `EXPO_PUBLIC_ANALYZE_API_URL` to your local server (e.g. `http://localhost:5050` or your machine’s LAN IP when testing on a device).
- **Auth and data:** Sign-in and user data are handled by Firebase (Auth and Firestore). The last feedback is also stored locally (e.g. AsyncStorage) so the Resume tab can show it without re-fetching.

---

*This manual will be updated with detailed step-by-step instructions and screenshots as features are finalized.*
