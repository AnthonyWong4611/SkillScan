# HW04 Evaluation Artifacts

This folder contains my HW04 materials for the Evaluation topic.

## Structure

- `HW04.md`
  - Part A baseline documentation.
  - Describes the starting state of SkillScan before my HW04-B contribution.
- `HW04-B.md`
  - Part B summary of my evaluation/testing contribution.
  - Explains the purpose and scope of the automated test suite.
- `screenshots-hw04A.md`
  - Visual baseline writeup for the app's major screens and interaction states.
- `screenshots/`
  - Raw screenshot images referenced in `screenshots-hw04A.md`.
- `hw04b-tests-passed.png`
  - Visual proof that the HW04-B automated test suite runs successfully.
- `tests-hw04B/`
  - Self-contained automated evaluation suite for HW04-B.
  - Includes unit, integration, and end-to-end-style workflow tests.

## Main Contribution

The main HW04-B contribution is the automated testing suite in `tests-hw04B/`.
It is runnable with one command:

```bash
zsh run_tests.sh
```

from inside `tests-hw04B/`, or:

```bash
zsh team/shashank790/HW04/tests-hw04B/run_tests.sh
```

from the repository root.

## Notes

- All test artifacts remain inside this HW04 folder.
- The suite reads existing app source from `resume/` but does not modify it.
- `tests-hw04B/HW04B-Test-Suite.md` contains the detailed breakdown of the test suite itself.