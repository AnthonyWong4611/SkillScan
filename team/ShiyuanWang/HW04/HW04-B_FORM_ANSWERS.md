# HW04-B Form Answers (Documentation) – Copy-paste draft

Use the text below in the course submission form. Replace `[ASSESSMENT_PARTNER]` with the name of the teammate who is designated to comment on your solution (from Part A).

---

## Q2: Staying the Course or Pivot?

**Choice:** Agenda as planned

**If you pivoted (skip if you stayed the course):** N/A — I stayed with the planned Documentation scope (User Manual, linking it from the repo, and GitHub Kanban/issue organization).

**Starting point (if you pivoted):** N/A

**Person designated to comment on my solution:** [ASSESSMENT_PARTNER]

---

## Q3: GitHub folder

**Folder that contains my contribution:**

- **Primary:** `team/ShiyuanWang/HW04/` — contains `README.md` (explains overall structure and lists affected folders), `HW04.md` (scope, starting point, main results with pointers), and `STARTING_POINT.md` (state before contribution).
- **Deliverables (distributed in repo):**
  - `docs/MANUAL.md` — User Manual (main deliverable).
  - `docs/ISSUE_LAB08_USER_MANUAL.md` — Lab08 user-manual issue template.
  - Repository root `README.md` — updated with User Manual link.
  - `team/contributions/contrib_Shiyuan.md` — my contribution write-up (Process/Documentation).
  - **GitHub project board (Kanban)** — issues and columns: I cleaned and organized the board, created/curated issues from user feedback, and assigned work (evidence: board state, `team/PRODUCT_BACKLOG.md`, retros).

All of these are listed and described in `team/ShiyuanWang/HW04/README.md`.

---

## Q4: Scope and Purpose

**Type(s) of documentation:**

- User manual (end-user facing: product purpose, audience, feature sections, installation/getting started).
- Installation and getting-started procedures (summarized in manual; detailed in README).
- Process/documentation support (Lab08 issue template, contribution write-up in `team/contributions/`).
- **Team work and project tracking:** GitHub Kanban board and issue organization—cleaning and organizing the project board, creating/curating issues from user feedback, assigning work, and keeping the board in a clear state so the team can coordinate (documenting process and decisions via backlog and retros).

**Specific problem:**

The repo had no user manual and no single document that (1) stated product purpose and intended audience and (2) provided a clear structure (section headings) for documenting how to use the app and its features. Lab08 requires such a manual linked from the repo (`./docs/MANUAL.md`).

**Acceptance criteria / Definition of Done:**

- `docs/MANUAL.md` exists with product purpose and intended user audience.
- Manual has section headings for main features (getting started, sign-in, upload, feedback, job recommendations, profile/settings, theme, resume history) with at least placeholder or short content.
- User Manual is linked from the repository (README).
- Document is written so it can be extended later with step-by-step instructions and screenshots.

**Main audience:** End users (students, job seekers) and future documenters. **Added value:** One discoverable, linked user manual that satisfies Lab08 and gives a clear structure for ongoing feature documentation.

---

## Q5: Main Products/Results

**Plain-text description:**

I added the User Manual (`docs/MANUAL.md`) required for Lab08. Before this, the repo had no user manual and no linked, user-facing doc that stated purpose, audience, and feature structure. The manual now includes: product purpose (AI resume feedback via Gemini, PDF/image upload, score and suggestions); intended audience (college students, recent grads, career changers, job seekers); and section headings with short content for Getting Started/Installation, Sign In and Account, Uploading Your Resume, Viewing Your Feedback, Job Recommendations, Profile and Settings, Theme and Appearance, and Resume History. I updated the root README to link to the manual. I also added `docs/ISSUE_LAB08_USER_MANUAL.md` as a reusable issue template for the Lab08 task and contributed `team/contributions/contrib_Shiyuan.md` for team documentation. As Product Owner, I cleaned and organized the GitHub Kanban board: creating and curating issues from user feedback, assigning work to the team, and keeping the board in a clear state so the team can track and pick up work (retros had noted board confusion; this process/documentation work supports coordination). The manual is written so the team can add step-by-step instructions and screenshots later.

**Pointers to documents (in `team/ShiyuanWang/HW04/`):**

- **README.md** — Describes folder structure and lists all affected folders and deliverables.
- **HW04.md** — Summarizes planned scope, starting point, and main results with pointers to `docs/MANUAL.md`, root README, and other docs.
- **STARTING_POINT.md** — Describes repo state before the contribution (no MANUAL.md, no User Manual link) and references PR #158 / branch `SW-add-user-Manual`.

The main deliverable is **`docs/MANUAL.md`**; the README link is in the repository root **`README.md`**.

---

## Q6: Resources Used

- Existing repo docs: `docs/DESIGN.md`, root `README.md` (for consistency and installation details).
- Lab08 requirements (user manual, product purpose, audience, section headings, link from repo).
- Markdown for structure and formatting.
- GitHub (branch `SW-add-user-Manual`, PR #158) for submission and review.
- Team discussions and product backlog for feature list and section structure.
- GitHub project board (Kanban) for issue creation, assignment, and organization; `team/PRODUCT_BACKLOG.md` and retros for backlog and process context.

---

## Q7: Impact on Project

**What I learned:**

Documenting the app in one place (purpose, audience, feature sections) made it clearer what we promise to users and what we still need to document in depth (e.g. step-by-step flows and screenshots). Keeping the manual in `docs/` and linking it from the README gives a single entry point for user-facing docs and aligns with Lab08. Cleaning and organizing the Kanban board (issues, assignments, clear columns) reinforced that process documentation and a visible backlog help the team coordinate and avoid duplicate or unclear work.

**Is the project better off?**

Yes. We now have a Lab08-compliant user manual that is linked and discoverable, a clear structure for feature documentation, and a template (issue + folder) for future manual updates. The Kanban board is cleaner and more organized so the team can see what’s in progress and what to pick up. New contributors and evaluators can quickly understand the product and where to add or find instructions.
