# HW04 – Ayala Wang – Feedback Screen Implementation

## Overview
This README documents the structure and organization of the HW04 contribution focused on improving the feedback screen UI/UX with actionable location guidance and responsive design.

## Project Structure

```
team/AyalaWang/HW04/
├── README.md (this file)
├── HW04.md (submission responses)
├── feedbackpage-BEFORE.png
├── feedback-priorityactions-BEFORE.jpeg
├── feedbackpage-AFTER.png (to be added)
└── resume-focus-panel-AFTER.jpeg (to be added)
```

## Implementation Files

### Core Implementation
- **resume/app/feedback.tsx** – Main feedback screen with ActionCard component, resume focus panel, state management
- **resume/components/design-action-card.tsx** – Dashboard preview card showing priority actions with location
- **resume/utils/feedback.ts** – buildPriorityActions() utility for parsing API data
- **resume/types/feedback.ts** – FeedbackData and PriorityAction type definitions
- **resume/app/(tabs)/index.tsx** – Dashboard integrating priority action preview
- **resume/contexts/ThemeProvider.tsx** – Theme context for light/dark mode
- **resume/constants/theme.ts** – Color palette definitions

## Key Features Implemented

**What + Where Display** – Each action card shows action text and location/section  
**Fallback Handling** – Graceful degradation when location metadata missing  
**Expandable Panel** – Resume focus panel opens on "See more" click  
**Responsive Layout** – Side-by-side on desktop, stacked on mobile  
**Detailed Guidance** – Step-by-step instructions for applying changes  
**Type Safety** – Full TypeScript implementation with no ESLint errors  

## Data Flow

API Feedback Response → buildPriorityActions(weaknesses, improvements) → mergedPriorityActions array → ActionCard renders each item → User expands → Resume focus panel displays → User applies → Changes tracked and persisted

## Before vs. After

**Before:** Static text-only actions, no location context, non-responsive  
**After:** Actionable "What+Where" cards, expandable detail panel, responsive design, fallback handling

## Related Pull Requests

- PR #156: "AW - improved the UI for the feedback screen"
- PR #143: "AW - merged the priority actions with suggestions and made fix all button"
- PR #144: "AW - hw04 md file added"
- PR #147: "move md file to inside folder"

## How to Review

1. Read: team/AyalaWang/HW04/HW04.md (submission details)
2. Compare: feedbackpage-BEFORE.png vs feedbackpage-AFTER.png
3. Review: resume/app/feedback.tsx (main implementation)
4. Check: resume/utils/feedback.ts (data transformation)
5. Verify: resume/types/feedback.ts (type definitions)

---

**Author:** Ayala Wang  
**Repository:** ucsb-cs184-w26/team09-SkillScan  
**Last Updated:** March 6, 2026
