"""Tests for rule-based resume literacy scoring."""

from services.literacy_score import compute_literacy_score


def test_literacy_score_strong_resume_shape():
    payload = {
        "parsed_resume": {
            "contact": {
                "name": "Alex Doe",
                "email": "alex@example.com",
                "phone": "(555) 123-4567",
                "links": ["https://linkedin.com/in/alex-doe"],
            },
            "summary": "Entry-level software engineer with internship experience.",
            "experience": [
                {
                    "title": "Software Engineer Intern",
                    "org": "Example Corp",
                    "bullets": [
                        "Built internal tooling in Python.",
                        "Improved ETL processing speed by 20%.",
                    ],
                },
                {
                    "title": "Teaching Assistant",
                    "org": "University",
                    "bullets": [
                        "Held weekly office hours.",
                        "Supported over 60 students in data structures.",
                    ],
                },
            ],
            "education": [{"school": "University of California", "degree": "B.S. CS"}],
            "skills": [{"category": "Languages", "skills": ["Python", "Java"]}],
        }
    }

    assert compute_literacy_score(payload) >= 80


def test_literacy_score_penalizes_missing_content_and_placeholders():
    payload = {
        "parsed_resume": {
            "contact": {"name": "Your Name", "email": None, "phone": None, "links": []},
            "summary": "Lorem ipsum sample resume to be filled.",
            "experience": [],
            "education": [],
            "skills": [],
        }
    }

    assert compute_literacy_score(payload) <= 30

