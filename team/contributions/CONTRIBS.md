# Team Roles and GitHub Contributions

## Contributors Graph Snapshot (provided image)
- `shashank790`: 60 commits
- `andrew05060414`: 58 commits
- `JiaaoZheng`: 51 commits
- `anthonywong461`: 30 commits
- `AyalaWang`: 29 commits
- `junjiel123`: 22 commits
- `DderrickLee`: 19 commits

## Graph vs Contributions: Mismatch Explanation
- The contributors graph measures commit count only; it does not measure impact, design ownership, review effort, debugging sessions, pair-programming time, or documentation/process work.
- Account-name differences can make attribution look inconsistent. In this repo, `JiaaoZheng` corresponds to Fred Zheng, and Shiyuan's work may appear under account/name variants such as "Andrew"/"Andrew Wang".
- A member can have fewer commits but still contribute high-impact work (for example architecture, CI/CD setup, release debugging, UI system design, or key integration fixes).

---

## Anthony Wong

### Frontend Development
- Implemented the resume upload interface using Expo and React Native.
- Integrated file selection for camera, gallery, and document uploads.
- Added loading state handling and navigation to the analysis screen.
- Fixed web compatibility issues with file uploads.

### Backend Integration
- Connected the frontend upload flow with the Flask backend `/analyze` endpoint.
- Implemented logic to convert blob URIs into `File` objects for web compatibility.

### Debugging and Infrastructure
- Helped resolve CORS issues between the Expo frontend and Flask backend.
- Assisted with dependency setup and environment configuration.

### Graph vs Ground Truth (Anthony)
- `anthonywong461` shows 30 commits, which aligns with Anthony's direct implementation focus on upload UI and backend integration.

---

## Ayala Wang

### Overview
Ayala primarily contributed to implementation and improvement of the Feedback page in the SkillScan mobile application, focusing on UX improvements, reduced scrolling, and interactive suggestion-application flows.

### Implementation Contributions
- Redesigned the Feedback page UI to make it cleaner and more mobile-friendly.
- Merged the "Priority Actions" and "Suggestions" sections into one unified section to simplify layout and reduce page length.
- Implemented interactive checkboxes so users can select resume improvement suggestions to apply.
- Worked on functionality for an "APPLY ALL CHANGES" button that generates an updated resume PDF based on selected suggestions.

### UI / Frontend Work
- Improved layout and structure of the Feedback page for a better mobile experience.
- Reorganized feedback content so it is easier to read and interact with.
- Implemented UI components supporting interaction with feedback suggestions.

### Backend / Functional Integration
- Contributed backend-side work needed to support applying selected feedback items.
- Helped connect UI interactions to logic that processes and generates an updated resume PDF.

### Graph vs Ground Truth (Ayala)
- `AyalaWang` shows 29 commits. His contribution scope includes substantial UI/UX restructuring and feature-shaping discussion, so impact is somewhat larger than commit volume alone suggests.

---

## Derrick Lee

### Frontend
- Created Profile Screen
- Created functions to update user email and password changes
- Created initial hooks for camera and file upload
- Added logo to the user login screen

### Backend
- Refactored backend
- Created scoring logic for the backend
- Created a regression benchmark for scoring logic

### Graph vs Ground Truth (Derrick)
- `DderrickLee` shows 19 commits.

---

## Fred Zheng

### Documentation and Team Process Contributions
- Recorded most of the team documentation.
- Hosted and documented 7 sprint meetings throughout the quarter in `team/sprint01` and `team/sprint02`.
- Hosted and documented 3 retrospectives throughout the quarter in `team/retrospectives`.
- Wrote `USER_FEEDBACK_NEED.md` for inter-team reviews in `team/evaluation`.
- Wrote `docs/DESIGN.md`.
- Helped guide team meetings to keep planning and execution on track.

### Implementation Contributions
- PR [#154](https://github.com/ucsb-cs184-w26/team09-SkillScan/pull/154): Implemented home-screen redirect logic so returning users with resume upload history on the server are automatically redirected to the resume screen (`index`).

### Attribution Note
- Fred's commits are attributed under the GitHub account `JiaaoZheng` in the contributors graph.

### Graph vs Ground Truth (Fred)
- `JiaaoZheng` shows 51 commits, Fred also contributed significant team process/documentation work that is intentionally documented here even though it is not reflected in code-commit metrics.

---

## Junjie Liu

### Implementation Contributions
- Adjusted/implemented light/dark theme that is consistent throughout the app. Light/dark theme also follows system defaults.
- Adjusted UI to better visibility in light mode.
- Assisted in improving response screen & job description input. 
- Added in toggle button animation to fix display error.
- Assisted in logo creation.
  
- Non-coding contributions (testing, reviews, planning, docs): Assisted in Peer Evaluation feedback & story creation.

### Graph vs Ground Truth (Junjie)
- `junjiel123` shows 22 commits. Junjie also contributed somewhat to team documentation that is documented in the repository but not reflected in code-commit metrics.

---

## Shashank Bhagwani

### Primary Contributions
1. PR [#33](https://github.com/ucsb-cs184-w26/team09-SkillScan/pull/33): Implemented authentication and onboarding with Firebase (login/register screens, Firebase Auth, Firestore user documents).
2. PR [#47](https://github.com/ucsb-cs184-w26/team09-SkillScan/pull/47): Implemented resume upload entry flow after authentication, username display on upload screen, and route cleanup.
3. PR [#81](https://github.com/ucsb-cs184-w26/team09-SkillScan/pull/81): Prepared MVP Android release build (signed APK via Expo/EAS), resolved build issues, verified core flow on device.
4. PR [#89](https://github.com/ucsb-cs184-w26/team09-SkillScan/pull/89): Implemented resume history feature backed by Firestore (save/retrieve metadata and feedback, history UI).
5. PR [#126](https://github.com/ucsb-cs184-w26/team09-SkillScan/pull/126): Implemented job recommendation integration via Adzuna API and rendered recommendation cards in feedback.
6. PR [#142](https://github.com/ucsb-cs184-w26/team09-SkillScan/pull/142): Updated backend hosting configuration to Azure and frontend API calls for reliability.
7. PR [#161](https://github.com/ucsb-cs184-w26/team09-SkillScan/pull/161): Implemented HW04 evaluation tests/docs (unit and integration tests; reported 22/22 passing).

### Additional Contributions
Worked on debugging integration issues across frontend, backend API, and Firestore; assisted with build fixes, auth UI polish, and upload/feedback reliability.

### Graph vs Ground Truth (Shashank)
- `shashank790` shows 60 commits and this generally matches his broad implementation ownership (auth, upload flow, history, recommendations, test suite).

---

## Shiyuan Wang (Andrew)

### Leadership and Product
- As Product Owner, drove planning, key product decisions, and team coordination.
- Reviewed and merged PRs, keeping the codebase aligned with product direction.
- Collected user feedback, translated it into actionable issues, and assigned work.
- Helped teammates adopt AI coding tools (Cursor/Codex) in development workflow.

### Design and Frontend
- Designed the app UI before MVP and led a UI overhaul using a Tailwind/NativeWind design system.
- Implemented frontend shared components (for example: ResumeStrengthCard, ScoreGauge, DesignTabBar), screen refactors, and design tokens.
- Continued usability-focused design updates after MVP, including expanding feedback layout from 3 to 5 categories and supporting light/dark themes.

### Process and Quality
- Set up CI/CD to improve consistency and catch issues earlier.
- Added frontend unit tests and fixed app bugs (mostly UI plus PDF display related behavior).
- Contributed documentation (`README`, backend setup, design docs) and user manual (`docs/MANUAL.md`).

### Graph vs Ground Truth (Shiyuan)
- `andrew05060414` shows 58 commits. Shiyuan also carried Product Owner responsibilities (planning/review/coordination) and design-system direction, so total project contribution extends beyond what commit count alone can show.

---
