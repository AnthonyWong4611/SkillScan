"""Benchmark-style regression tests for resume literacy scoring.

This benchmark uses frozen resume payloads and checks that their literacy
scores stay within expected ranges. The ranges are intentionally wide enough
to tolerate modest scoring changes while still catching major regressions.

Each case can optionally define a baseline score and warning delta. When a
score stays within range but drifts too far from baseline, the test emits a
warning instead of failing.

These tests are meant for CI and for validating future literacy-score rubric
changes against a stable set of representative resume payloads.
"""

from __future__ import annotations

import json
import importlib.util
import warnings
from pathlib import Path

import pytest

BACKEND_ROOT = Path(__file__).resolve().parents[1]
LITERACY_SCORE_PATH = BACKEND_ROOT / "services" / "literacy_score.py"
MODULE_SPEC = importlib.util.spec_from_file_location(
    "literacy_score", LITERACY_SCORE_PATH
)
if MODULE_SPEC is None or MODULE_SPEC.loader is None:
    raise ImportError(f"Could not load module from {LITERACY_SCORE_PATH}")
literacy_score_module = importlib.util.module_from_spec(MODULE_SPEC)
MODULE_SPEC.loader.exec_module(literacy_score_module)
compute_literacy_score = literacy_score_module.compute_literacy_score


FIXTURE_DIR = Path(__file__).parent / "fixtures" / "literacy_score"
MANIFEST_PATH = FIXTURE_DIR / "manifest.json"
MANIFEST = json.loads(MANIFEST_PATH.read_text())
CASES = MANIFEST["cases"]


def _load_payload(fixture_name: str) -> dict:
    return json.loads((FIXTURE_DIR / fixture_name).read_text())


@pytest.mark.parametrize("case", CASES, ids=[case["id"] for case in CASES])
def test_literacy_score_benchmark_ranges(case: dict) -> None:
    payload = _load_payload(case["fixture"])
    score = compute_literacy_score(payload)

    if not case["expected_min"] <= score <= case["expected_max"]:
        pytest.fail(
            f"{case['id']} scored {score}, expected "
            f"{case['expected_min']}-{case['expected_max']}. "
            f"Notes: {case['notes']}"
        )

    baseline_score = case.get("baseline_score")
    warning_delta = case.get("warning_delta")
    if isinstance(baseline_score, int) and isinstance(warning_delta, int):
        drift = abs(score - baseline_score)
        if drift > warning_delta:
            warnings.warn(
                (
                    f"{case['id']} drifted by {drift} points from baseline "
                    f"{baseline_score} while still passing the configured range."
                ),
                UserWarning,
                stacklevel=1,
            )
