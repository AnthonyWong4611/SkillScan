# SkillScan User Manual

## Product Purpose

SkillScan is a cross-platform mobile application that helps you evaluate and improve your resume using AI-powered feedback. You can upload your resume as a PDF or image, and the app uses Google Gemini to generate a structured score and actionable suggestions. The goal is to give you quick, accessible resume insights directly from your phone without waiting for a manual review.

## Intended User Audience

SkillScan is designed for:

- **College students** preparing for internships or full-time roles
- **Recent graduates** entering the job market
- **Career changers** updating their resumes
- **Job seekers** who want to strengthen their existing resumes

---

## App Overview

SkillScan is a mobile-first app built with React Native and Expo. The current app includes five tabs:

| Tab | Purpose |
| --- | --- |
| **Activity** | Main dashboard showing your latest resume score, ATS readability, top priority item, and saved job matches. |
| **My Resumes** | History of saved resume analyses. |
| **Scan** | Upload or capture a resume, then start analysis. |
| **Recommended Jobs** | Saved job recommendations from past resume analyses. |
| **Profile** | Account details, theme toggle, and sign out. |

You must sign in to use the app. After analysis, feedback is shown on a dedicated **Feedback** screen, and the latest result is also reflected in **Activity**.

---

## Feature Sections

### 1. Getting Started and Installation

**What you need**

- **Android:** Download the APK from the [SkillScan releases](https://github.com/ucsb-cs184-w26/team09-SkillScan/releases) and install it on your device. The current release artifact is `skillscan_final.apk`.
- **iOS:** Direct installation is not supported without TestFlight. You can still run the app locally using Expo Go or a simulator if you have the project set up.
- **Run locally:** You need Node.js 18+, pnpm, Python 3.10+, uv, a Google Gemini API key, and a Firebase project for Auth and Firestore. See the project [README](../README.md) for setup details.

**First launch**

- Open the app. If you are not signed in, you will be taken to the **Login** screen.
- Create an account from **Register**, then sign in with email and password.

---

### 2. Sign In and Account

**Login**

- On the Login screen, enter your **email** and **password**, then tap **Sign In**.
- If credentials are valid, you are redirected into the main app tabs.

**Register**

- On the Register screen, enter **email**, **password**, and **confirm password**.
- Passwords must match.
- A username is automatically derived from the part of your email before `@`.
- After successful registration you are signed in and taken into the main app tabs.

**After sign-in**

- Your account is stored in Firebase Auth.
- A matching profile document is stored in Firestore and includes your username, display name, and login metadata.

---

### 3. Uploading Your Resume

**Where to upload**

- Open the **Scan** tab.

**Ways to add a resume**

1. **Camera**: Take a new photo of your resume.
2. **File**: Open the document picker and choose a PDF or supported image file.
3. **Photo gallery tiles**: Tap one of your recent photos to use it as the selected resume image.

**Allowed formats and size**

- **Formats:** PDF, JPEG, PNG, and WebP
- **Maximum file size:** 10 MB

**After selecting a file**

- The selected file appears in a preview card.
- PDFs show a document-style preview with the file name.
- Images show a visual preview.
- Tap **Scan This Resume** to begin analysis.
- Tap **Clear selection** if you want to choose a different file.

---

### 4. Viewing Your Feedback

**Loading screen**

- After you start analysis, a loading screen appears while the app uploads your file and waits for backend processing.
- The status text cycles through steps such as **Uploading resume...**, **Analyzing keywords & ATS...**, and **Almost there...**.

**Feedback screen**

- **Resume strength / score**: Overall score for the current resume
- **Priority actions**: Expandable action cards built from weaknesses, improvements, and rewrite suggestions
- **Strengths**: Positive aspects of the resume
- **Weaknesses**: Areas that need improvement
- **Email me these suggestions**: Opens an email draft with your suggestions
- **Edit now**: Opens the in-app resume editor when the current resume session supports it
- **Recommended jobs**: Matching job listings tied to this resume when recommendations are available

**Activity tab**

- After at least one successful analysis, the **Activity** tab shows a summary of your latest resume.
- This includes your score, **Actions & Suggestions**, **ATS Readability**, a **Top Priority** section, and saved job matches under **Matched for you**.
- If no resume has been analyzed yet, the tab shows an empty state with an **Upload & Scan** button.

---

### 5. Job Recommendations

- SkillScan attempts to fetch job recommendations after resume analysis.
- When available, they appear on the **Feedback** screen and are also saved into the **Recommended Jobs** tab.
- The dedicated jobs tab groups recommendations by resume upload, so you can revisit older matches later.
- Opening a job card launches the external application link for that role.

---

### 6. Profile and Settings

**Where to find it**

- Open the **Profile** tab, which is the fifth tab in the current app.

**What is on the Profile tab**

- Your avatar initial
- Your display name and username
- Resume and job-match summary counts
- **Personal Info**, which opens the profile edit screen
- **Light / Dark Mode**, which toggles the saved theme preference
- **Sign Out**

**Personal Info**

- On the Personal Info screen, you can update your username, email address, and password.

**Sign out**

- **Sign Out** logs you out of Firebase Auth and returns you to the login flow.

---

### 7. Theme and Appearance

- The app supports **light** and **dark** themes.
- Change the theme from **Profile** using **Light / Dark Mode**.
- The app follows the system theme by default until you manually toggle it.
- After you manually toggle it, the preference is stored locally and reused on the next launch.

---

### 8. Resume History

- Open the **My Resumes** tab to view saved analyses.
- Each entry shows the file name, upload date, and score badge.
- Tapping a resume opens its saved feedback.
- The most recent resume may also show **Edit now** if it is tied to the current editable session.

---

## Technical Notes

- **Backend:** The app sends uploads to a Flask backend for Gemini-based resume analysis using `POST /analyze`. It also requests job recommendations through `POST /jobs/recommendations`.
- **Backend configuration:** By default, the mobile app uses `https://skillscan-backend.azurewebsites.net` and falls back to `https://skillscan-backend.onrender.com` if needed. For local development, you can run the backend yourself and set `EXPO_PUBLIC_ANALYZE_API_URL` to `http://localhost:5050` or to your machine’s LAN IP for testing on a physical device.
- **Hosted backend note:** The Azure and Render deployments are on free service tiers, so they may respond slowly or occasionally be temporarily unavailable. They are the intended hosted backends for the project, but continuous uptime is not guaranteed.
- **Auth and data:** Authentication and saved user data are handled by Firebase Auth and Firestore.
- **Local storage:** The app stores some client-side state locally, including the last feedback result and theme preference.
