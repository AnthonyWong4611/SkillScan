"""Rule-based literacy/format scoring from parsed resume text."""

from __future__ import annotations

import re
from typing import Any

EMAIL_RE = re.compile(r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b", re.IGNORECASE)
PHONE_RE = re.compile(r"(?:\+?\d[\d\-\s().]{7,}\d)")
LINKEDIN_RE = re.compile(r"(linkedin\.com/in/|linkedin\.com/company/)", re.IGNORECASE)
PLACEHOLDER_RE = re.compile(
    r"\b(lorem ipsum|your name|sample resume|insert .* here|to be filled|xxx+)\b",
    re.IGNORECASE,
)


def _flatten_strings(value: Any) -> list[str]:
    if value is None:
        return []
    if isinstance(value, str):
        text = value.strip()
        return [text] if text else []
    if isinstance(value, dict):
        out: list[str] = []
        for nested in value.values():
            out.extend(_flatten_strings(nested))
        return out
    if isinstance(value, list):
        out: list[str] = []
        for nested in value:
            out.extend(_flatten_strings(nested))
        return out
    return []


def _safe_len(value: Any) -> int:
    return len(value) if isinstance(value, list) else 0


def _count_experience_bullets(parsed_resume: dict[str, Any]) -> int:
    experience = parsed_resume.get("experience")
    if not isinstance(experience, list):
        return 0

    total = 0
    for item in experience:
        if not isinstance(item, dict):
            continue
        bullets = item.get("bullets")
        if isinstance(bullets, list):
            total += sum(1 for b in bullets if isinstance(b, str) and b.strip())
    return total


def _has_contact_info(contact: dict[str, Any], full_text: str) -> bool:
    email = contact.get("email") if isinstance(contact, dict) else None
    phone = contact.get("phone") if isinstance(contact, dict) else None
    links = contact.get("links") if isinstance(contact, dict) else None

    if isinstance(email, str) and EMAIL_RE.search(email):
        return True
    if isinstance(phone, str) and PHONE_RE.search(phone):
        return True
    if isinstance(links, list) and any(
        isinstance(link, str) and LINKEDIN_RE.search(link) for link in links
    ):
        return True

    return bool(
        EMAIL_RE.search(full_text)
        or PHONE_RE.search(full_text)
        or LINKEDIN_RE.search(full_text)
    )


def compute_literacy_score(analysis_payload: dict[str, Any]) -> int:
    """
    Compute a deterministic resume literacy/format score (0-100).

    Rubric:
    - Contact info present: 25
    - Expected sections present (experience, education, skills): 25
    - Bullet usage in experience: 20
    - Reasonable length: 20
    - Placeholder text penalty: up to -10
    """
    parsed_resume = analysis_payload.get("parsed_resume")
    if not isinstance(parsed_resume, dict):
        parsed_resume = {}

    corpus = " ".join(_flatten_strings(parsed_resume))
    token_count = len(re.findall(r"\b\w+\b", corpus))

    # 1) Contact info (25)
    contact = parsed_resume.get("contact") if isinstance(parsed_resume, dict) else {}
    contact_score = 25 if _has_contact_info(contact, corpus) else 0

    # 2) Expected sections (25)
    expected_sections = (
        _safe_len(parsed_resume.get("experience")) > 0,
        _safe_len(parsed_resume.get("education")) > 0,
        _safe_len(parsed_resume.get("skills")) > 0,
    )
    section_score = round((sum(1 for present in expected_sections if present) / 3) * 25)

    # 3) Bullet usage in experience (20)
    bullet_count = _count_experience_bullets(parsed_resume)
    if bullet_count >= 4:
        bullet_score = 20
    elif bullet_count >= 2:
        bullet_score = 14
    elif bullet_count == 1:
        bullet_score = 8
    else:
        bullet_score = 0

    # 4) Reasonable length (20)
    if token_count < 40:
        length_score = 0
    elif token_count <= 1200:
        length_score = 20
    elif token_count <= 1800:
        length_score = 12
    else:
        length_score = 5

    # 5) Placeholder penalty (-10 max)
    placeholder_hits = len(PLACEHOLDER_RE.findall(corpus))
    placeholder_penalty = min(10, placeholder_hits * 5)
    print(
        f"Literacy score breakdown: contact={contact_score}, sections={section_score}, bullets={bullet_score}, length={length_score}, placeholder_penalty={placeholder_penalty}"
    )
    final_score = contact_score + section_score + bullet_score + length_score - placeholder_penalty
    return max(0, min(100, int(final_score)))

