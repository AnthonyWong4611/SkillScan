## HW04B Test Suite

For the HW04 evaluation deliverable, I added a separate automated testing folder at `team/shashank790/HW04/tests-hw04B`.

The suite is designed so it can be run with a single command:

```bash
zsh run_tests.sh
```

when executed from inside `team/shashank790/HW04/tests-hw04B`, or:

```bash
zsh team/shashank790/HW04/tests-hw04B/run_tests.sh
```

from the repository root.

The suite includes:

- Unit tests for `resume/utils/feedback.ts`
- Unit tests for `resume/utils/pendingUpload.ts`
- Source-driven tests for helper logic inside `resume/app/feedback.tsx`
- Mocked tests for upload-picker behavior in `resume/hooks/use-file-picker.ts`
- Integration tests for upload-to-feedback data flow
- End-to-end-style workflow scenario tests covering successful and failure-path resume analysis behavior

All test artifacts remain inside the HW04 folder and do not modify the `resume/` application source.