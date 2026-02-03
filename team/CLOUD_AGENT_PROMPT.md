# Prompt for cloud agent – SkillScan repo

Copy everything below the line into your cloud agent. It gives full context and the remaining work.

---

## Project

**team09-SkillScan** – React Native (Expo) mobile app for resume feedback. Users upload a resume (PDF/image), the app sends it to a Flask backend that uses Google Gemini, and the user sees structured feedback (strengths, weaknesses, suggestions, rewritten bullet). Mobile-first: prefer voice and minimal typing; no heavy in-app resume editing or PDF export on mobile.

## Repo structure

- **resume/** – Expo app (app/, components/, constants/, hooks/, etc.). Use **npm** (package.json, package-lock.json). Run: `cd resume && npm install && npx expo start`.
- **resume/backend/** – Flask API (Gemini). Use **uv**. Run: `cd resume/backend && uv sync && uv run python server.py`. Needs `.env` with `GEMINI_API_KEY`. See `resume/backend/README.md`.
- **team/** – Team docs, retros, issue drafts, this prompt.
- **send-to-gemini/** – Removed from main; may exist only on a test branch. Do not use; backend lives in `resume/backend`.

## Conventions

- **Frontend:** npm (not pnpm/yarn). 2 spaces, single quotes, semicolons, TypeScript strict, max line 80 where reasonable.
- **Backend:** uv + pyproject.toml (no manual venv activate). Python 3.10+.
- **Mobile-first:** Avoid long forms and heavy text input; prefer voice, taps, copy/share. Complex editing/export = out of scope for the app.

## What’s already done

- Backend in `resume/backend` with uv (pyproject.toml, uv.lock), README with setup/run.
- Root README has a Backend section pointing to `resume/backend`.
- Lockfile cleanup: one lockfile per area (uv.lock for backend, package-lock.json for resume). npm is the default for the app.
- GitHub issues created: #63 remove send-to-gemini (done), #64 backend docs (done), #65 backend lockfile/gitignore (done), #66–#68 frontend upload/loading, feedback layout, empty+error states. Draft issues in `team/issue-drafts.md` (mock interview, suggestions, TTS, target role, mobile-first docs).

## What to do next (in order)

1. **Remove duplicate backend folder**  
   There is both `resume/backend/` and `resume/skillscan-backend/`. Delete `resume/skillscan-backend/` and add `resume/skillscan-backend/` to the root `.gitignore` so it isn’t re-added.

2. **Issue #66 – Frontend: upload flow and loading states**  
   - Upload: clear CTA, file picker or drag-drop, show allowed types (PDF/images) and max size.  
   - Loading: spinner or skeleton while waiting for `/analyze`; disable submit to prevent double-send; optional “Analyzing…” message.  
   - Errors: show a clear message and optional retry when upload or API fails.  
   Work in a branch (e.g. `feature/upload-loading`), then open a PR to main.

3. **Issue #67 – Frontend: feedback screen layout and polish**  
   - Layout: clear sections for overall assessment, strengths, weaknesses, suggestions, rewritten bullet; headings and list styling.  
   - Visual polish: spacing, typography, colors aligned with `resume/constants/theme.ts` (or existing design).  
   - Navigation: obvious way to go back to upload or home.  
   Branch and PR as above.

4. **Issue #68 – Frontend: empty and error states**  
   - Empty state: what to show when the user hasn’t uploaded a resume yet (e.g. upload CTA + short explanation).  
   - Error state: what to show when analysis fails (network/API) with retry or guidance.  
   Branch and PR as above.

5. **Optional – Docs: mobile-first scope**  
   Add a short “Platform” or “Scope” note in the root README (and optionally `resume/README.md`): primary platform is mobile; we prefer voice and minimal text input; heavy resume editing and PDF export are out of scope for the app. See `team/issue-drafts.md` for the full issue text.

6. **Optional – Future features (from issue drafts)**  
   When ready, create issues from `team/issue-drafts.md`: mock interview (voice-first), resume suggestions (copy/share only), TTS for feedback, optional target role, etc. Implement on branches and merge via PRs.

## API

- **Backend base:** `resume/backend` runs at `http://0.0.0.0:5050` by default.  
- **Endpoints:** `GET /` (health), `POST /analyze` with form field `file` (PDF or image).  
- **Response:** JSON with `overall`, `strengths`, `weaknesses`, `improvements`, `rewrite_example` (or similar; confirm against `resume/backend/server.py`).

## Checklist before closing

- [ ] No references to `send-to-gemini` in docs or code (backend is `resume/backend`).  
- [ ] New work is on a branch and merged via PR, not direct push to main.  
- [ ] Frontend uses npm; backend uses uv; lockfiles (package-lock.json, uv.lock) are committed.  
- [ ] UI changes are mobile-friendly (tap targets, minimal typing, optional voice where relevant).
