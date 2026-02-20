# PRODUCT_BACKLOG.md

## Team Information

**Project Name:** Skill Scan  

---

# 1. MVP Feedback Summary

## Positive Feedback
-  ATS Score + Resume Strength Scoring
-  Thorough, Structured, Actionable Feedback
-  Ease of Use + Upload/Scan Flexibility

## Pain Points Identified
-  Too Much Text / Overwhelming Feedback
-  Lack of Personalization
-  Performance / Latency

## Missing Features Identified
-  Job Description Matching
-  Version Tracking / Resume History
-  Human Reviewer / Pro Plan Differentiation

## Bugs Identified
-  Poor Feedback Readability UI
-  Unclear ATS Scoring Transparency
-  Loading State Clarity

## Resulting Product Decisions

-  Add Job Description Matching Engine (Core Differentiator)
-  Redesign Feedback UI
-  Add Resume Version History + Improvement Tracking

---

# 2. Product Backlog (Ordered by Priority)

> Backlog is ordered from highest priority (top) to lowest priority (bottom).  
> Stories near the top should be small and well understood.

---

---

## Story 1: 

**User(s):** Job seeker

**Description (What):**  
As a job seeker, I want to paste a job description so that my resume can be evaluated against it .

**Value (Why):**  I can tailor my resume to specific roles and increase interview chances.

**Estimate:**  

**Acceptance Criteria:**
-  User can paste job description 
-  System generates “Job Fit Score”
-  Missing keywords are highlighted
-  Suggestions are role-specific

---

## Story 2:

**User(s):**  Student applying to multiple roles

**Description (What):**  
As a student, I want to save multiple resume versions so that I can compare them.

**Value (Why):**  

**Estimate:**  I can track improvement over time.

**Acceptance Criteria:**
-  Multiple resumes stored per account
-  Each version shows score + date
-  User can compare two versions
-  Score trend graph visible

---

## Story 3:

**User(s):**  Mobile User

**Description (What):**  
As a mobile user, I want to have a short summary so that I can avoid reading full feedback.

**Value (Why):**  I avoid being overwhelmed.

**Estimate:**  

**Acceptance Criteria:**
-  “Quick Summary” section at top
-  Expand/collapse detailed sections
-  Weakness summary limited to 5 bullets

---

## Story 4:

**User(s):**  Resume editor  

**Description (What):**  
As a resume editor, I want to see comments attached to specific resume sections so that I can quickly navigate.

**Value (Why):**  I know exactly what to fix.

**Estimate:**  

**Acceptance Criteria:**
-  Resume preview shown
-  Highlighted text areas
-  Click highlight → show suggestion

---

## Story 5:

**User(s):**  Analytical user

**Description (What):**  
As an analytical user, I want to know how my ATS score is calculated so that I can trust the platform.

**Value (Why):**  I trust the platform more.

**Estimate:**  

**Acceptance Criteria:**
-  “How we score” page
-  Breakdown by categories
-  Clear explanation of weighting

---

## Story 6:

**User(s):**  Busy applicant

**Description (What):**  
As a busy applicant, I want a fully improved resume so that I don't have to spend too much time.

**Value (Why):**  Saves time editing manually.

**Estimate:**  

**Acceptance Criteria:**
-  “Generate Improved Resume” button
-  Preserves formatting
-  Downloadable PDF
-  

---

## Story 7:

**User(s):**  Engineering student

**Description (What):**  
As an engineering student, I want feedback tailored to my industry so that feedback becomes more relevant.

**Value (Why):**  Feedback becomes more relevant.

**Estimate:**  

**Acceptance Criteria:**
-  User selects target industry
-  Feedback adjusts accordingly
-  Industry-specific keywords included
-  

---

## Story 8:

**User(s):**  First time user

**Description (What):**  
As a first time user, I want to see analysis progress so that I know where I am in the process.

**Value (Why):**  I know the app isn’t broken.

**Estimate:**  

**Acceptance Criteria:**
-  “Parsing resume”
-  Multi-step loading screen
-  Completion < 15 seconds target
-  

---

# 3. Lower Priority / Future Stories

---

## Story 9:

**User(s):**  Premium user

**Description (What):**  
As a premium user, I want an enhanced AI to review my resume so that I can trust the result.

**Value (Why):**  I gain higher trust feedback.

**Estimate:**  

**Acceptance Criteria:**
-  Pro plan visible
-  Premium review request button
-  Review turnaround time displayed


---

## Story 10:

**User(s):**  Active job seeker

**Description (What):**  
As an active job seeker, I want suggested job listings based on my resume so that I can save time.

**Value (Why):**  I save time searching manually.

**Estimate:**  

**Acceptance Criteria:**
-  Resume skills extracted
-  Relevant jobs displayed
-  Filter by location / industry

---

# 4. Definition of Ready

A story is ready when:
-  Clear user persona identified
-  Problem statement defined
-  Acceptance criteria written and testable
-  No open product questions remain

---

# 5. Definition of Done

A story is done when:
-  All acceptance criteria pass
-  Code reviewed and merged
-  UI matches approved design
-  No critical bugs
-  Feature documented
