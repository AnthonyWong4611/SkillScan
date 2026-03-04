# HW04 Contribution - Home State + History-Aware Onboarding

## Contributor
- GitHub handle: `JiaaoZheng`
- Project: SkillScan

## Summary
This HW04 contribution improves the Home experience by correctly distinguishing:
- New users (no prior uploads/history) -> onboarding/upload guidance as primary
- Returning users (existing upload/history) -> history/dashboard-first experience, with upload as secondary

It also fixes auth entry routing so users land on Home and the state logic consistently runs.

---

## Problem Addressed
Before this contribution:
- Returning users could be treated as new users because Home relied too heavily on local cached feedback.
- Login/register redirected directly to Upload, bypassing Home state checks.

---

## Scope of Changes
### 1) History detection logic (Firestore-first)
- Added latest-resume lookup helper in:
  - `resume/utils/resumeUtils.ts`
- Home now checks backend resume history first, then local cache fallback.

### 2) Home UI state switching
- Updated logic in:
  - `resume/app/(tabs)/index.tsx`
- Home now switches correctly between:
  - Onboarding state (new user)
  - Returning-user state (dashboard/history shortcut)

### 3) Auth redirect alignment
- Updated redirect targets in:
  - `resume/app/(auth)/login.tsx`
  - `resume/app/(auth)/register.tsx`
- Redirect now goes to Home (`/(tabs)`) so state logic is applied.

---

## Affected Folders
- `team/JiaaoZheng/HW04`
- `resume/app/(tabs)`
- `resume/app/(auth)`
- `resume/utils`

---

## Acceptance Criteria (Definition of Done)
1. Existing history is determined by clear logic:
   - Firestore resume history as primary source
   - Async/local cache as fallback
2. Home UI reliably switches:
   - New user -> onboarding upload prompt
   - Returning user -> history/dashboard-first state
3. Relaunch persistence works:
   - Existing users are not treated as new each session
4. Auth flow lands on Home so the above logic always executes

---

## Validation / How to Review
1. Log in with a brand-new account:
   - Home should show onboarding upload guidance.
2. Upload and analyze one resume.
3. Return to Home:
   - Should show returning-user state (not first-time onboarding).
4. Close and relaunch app:
   - Existing user should still be recognized correctly.
5. Log out/in:
   - Redirect should land on Home, not directly on Upload.

---

## Tools / Resources Used
- React Native + Expo Router
- Firebase Auth + Firestore
- Team codebase docs and prior implementation
- AI-assisted design/debugging support
