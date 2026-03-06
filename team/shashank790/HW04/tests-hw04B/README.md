# HW04B Test Suite

This folder contains the full HW04B testing harness. It does not modify `resume/`; it only reads app source and runs tests from here.

## One Command

From this folder:

```bash
zsh run_tests.sh
```

From the repository root:

```bash
zsh team/shashank790/HW04/tests-hw04B/run_tests.sh
```

## What Runs

### Unit tests

- `unit/feedback.test.mjs`
- `unit/pendingUpload.test.mjs`
- `unit/feedbackScreenLogic.test.mjs`
- `unit/filePicker.test.mjs`

These cover:

- action-card generation
- title truncation logic
- temporary upload state
- feedback helper behavior inside `resume/app/feedback.tsx`
- picker normalization, permission handling, and oversize rejection in `resume/hooks/use-file-picker.ts`

### Integration tests

- `integration/upload_feedback_flow.test.mjs`

These cover:

- turning a valid upload result into actionable feedback data
- combining feedback utilities with feedback-screen helper logic
- recommendation payload parsing

### End-to-end-style workflow tests

- `e2e/resume_workflow_scenarios.test.mjs`

These cover:

- a happy-path resume upload and feedback scenario
- a failure-path scenario where recommendations are malformed but feedback still remains usable

## Design Notes

- Exported modules in `resume/utils/` are compiled into `.compiled/` and tested directly.
- Internal helper functions inside `resume/app/feedback.tsx` are loaded from source at test time and evaluated without changing the app code.
- `resume/hooks/use-file-picker.ts` is tested with dependency stubs for Expo pickers so the tests stay local and deterministic.
