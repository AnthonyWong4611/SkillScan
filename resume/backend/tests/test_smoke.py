"""Smoke tests for the Flask backend."""

import os
import pytest

# Set a fake key before importing the app so the module-level check passes.
os.environ.setdefault("GEMINI_API_KEY", "test-fake-key-for-ci")


@pytest.fixture()
def client():
    from server import app  # noqa: PLC0415

    app.config["TESTING"] = True
    with app.test_client() as c:
        yield c


def test_health_check(client):
    """GET / should return 200 and the backend index page."""
    response = client.get("/")
    assert response.status_code == 200
    assert b"SkillScan Backend" in response.data
    assert b"This backend is running. Available endpoints:" in response.data
    assert b"/analyze" in response.data


def test_analyze_no_file(client):
    """POST /analyze without a file should return 400."""
    response = client.post("/analyze")
    assert response.status_code == 400
