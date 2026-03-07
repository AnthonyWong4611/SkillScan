"""Rule-based literacy/format scoring from parsed resume text."""

from __future__ import annotations

import re
from typing import Any

EMAIL_RE = re.compile(r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b", re.IGNORECASE)
PHONE_RE = re.compile(r"(?:\+?\d[\d\-\s().]{7,}\d)")
LINKEDIN_RE = re.compile(r"(linkedin\.com/in/|linkedin\.com/company/)", re.IGNORECASE)
URL_RE = re.compile(
    r"(?:https?://|www\.)\S+|\b(?:github\.com|linkedin\.com|[A-Z0-9.-]+\.(?:com|io|dev|ai|org|net|me))(?:/\S*)?\b",
    re.IGNORECASE,
)
PLACEHOLDER_RE = re.compile(
    r"\b(lorem ipsum|your name|sample resume|insert .* here|to be filled|xxx+)\b",
    re.IGNORECASE,
)
ACTION_VERB_RE = re.compile(
    r"^\s*(built|developed|implemented|designed|optimized|led|created|automated|engineered|launched|improved|reduced|increased|delivered|managed|analyzed|owned|drove|spearheaded|architected|deployed)\b",
    re.IGNORECASE,
)
QUANTIFIED_IMPACT_RE = re.compile(r"(\d|\$|%|\b(?:x|hours?|days?|weeks?|months?|years?|mins?|minutes?|secs?|seconds?)\b)", re.IGNORECASE)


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


def _is_non_empty_string(value: Any) -> bool:
    return isinstance(value, str) and bool(value.strip())


def _valid_year(date_value: Any) -> bool:
    if not isinstance(date_value, dict):
        return False
    year = date_value.get("year")
    return isinstance(year, int) and 1900 <= year <= 2100


def _score_ratio(ratio: float, max_points: int, full: float, partial: float, low: float) -> int:
    if ratio >= full:
        return max_points
    if ratio >= partial:
        return round(max_points * 0.67)
    if ratio >= low:
        return round(max_points * 0.34)
    return 0


def _get_list(value: Any) -> list[Any]:
    return value if isinstance(value, list) else []


def _get_text_items(value: Any) -> list[str]:
    return [item.strip() for item in _get_list(value) if isinstance(item, str) and item.strip()]


def _get_experience_items(parsed_resume: dict[str, Any]) -> list[dict[str, Any]]:
    return [item for item in _get_list(parsed_resume.get("experience")) if isinstance(item, dict)]


def _get_project_items(parsed_resume: dict[str, Any]) -> list[dict[str, Any]]:
    return [item for item in _get_list(parsed_resume.get("projects")) if isinstance(item, dict)]


def _get_skill_items(parsed_resume: dict[str, Any]) -> list[dict[str, Any]]:
    return [item for item in _get_list(parsed_resume.get("skills")) if isinstance(item, dict)]


def _all_resume_bullets(parsed_resume: dict[str, Any]) -> list[str]:
    bullets: list[str] = []
    for item in _get_experience_items(parsed_resume):
        bullets.extend(_get_text_items(item.get("bullets")))
    for item in _get_project_items(parsed_resume):
        bullets.extend(_get_text_items(item.get("bullets")))
    return bullets


def _contact_score(contact: dict[str, Any], full_text: str) -> int:
    if not isinstance(contact, dict):
        contact = {}

    score = 0
    links = _get_text_items(contact.get("links"))

    if _is_non_empty_string(contact.get("name")):
        score += 3
    if isinstance(contact.get("email"), str) and EMAIL_RE.search(contact["email"]):
        score += 4
    elif EMAIL_RE.search(full_text):
        score += 4

    if isinstance(contact.get("phone"), str) and PHONE_RE.search(contact["phone"]):
        score += 3
    elif PHONE_RE.search(full_text):
        score += 3

    if _is_non_empty_string(contact.get("location")):
        score += 2

    if any(URL_RE.search(link) for link in links) or LINKEDIN_RE.search(full_text):
        score += 3

    return score


def _section_score(parsed_resume: dict[str, Any]) -> int:
    expected_sections = (
        _safe_len(parsed_resume.get("experience")) > 0,
        _safe_len(parsed_resume.get("education")) > 0,
        _safe_len(parsed_resume.get("skills")) > 0,
    )
    return round((sum(1 for present in expected_sections if present) / 3) * 10)


def _date_completeness_score(parsed_resume: dict[str, Any]) -> int:
    experience_items = _get_experience_items(parsed_resume)
    if not experience_items:
        return 0

    dated_entries = 0
    for item in experience_items:
        has_start = _valid_year(item.get("start_date"))
        is_current = item.get("is_current") is True
        has_end = _valid_year(item.get("end_date"))
        if has_start and (is_current or has_end):
            dated_entries += 1

    return _score_ratio(dated_entries / len(experience_items), 12, 0.8, 0.5, 0.01)


def _experience_completeness_score(parsed_resume: dict[str, Any]) -> int:
    experience_items = _get_experience_items(parsed_resume)
    if not experience_items:
        return 0

    total_item_score = 0.0
    for item in experience_items:
        bullets = _get_text_items(item.get("bullets"))
        item_score = 0.0
        if _is_non_empty_string(item.get("title")):
            item_score += 1.0
        if _is_non_empty_string(item.get("org")):
            item_score += 1.0
        if len(bullets) >= 1:
            item_score += 1.0
        if len(bullets) >= 2:
            item_score += 1.0
        total_item_score += item_score / 4.0

    return _score_ratio(total_item_score / len(experience_items), 12, 0.8, 0.6, 0.4)


def _project_score(parsed_resume: dict[str, Any]) -> int:
    projects = _get_project_items(parsed_resume)
    if not projects:
        return 0

    meaningful_projects = 0
    rich_projects = 0
    for item in projects:
        has_name = _is_non_empty_string(item.get("name"))
        bullets = _get_text_items(item.get("bullets"))
        tech = _get_text_items(item.get("tech"))
        links = _get_text_items(item.get("links"))
        has_detail = bool(bullets or tech or links or _is_non_empty_string(item.get("raw_text")))
        if has_name or has_detail:
            meaningful_projects += 1
        if bullets or tech:
            rich_projects += 1

    if meaningful_projects >= 2 and rich_projects >= 1:
        return 8
    if meaningful_projects >= 1 and rich_projects >= 1:
        return 6
    if meaningful_projects >= 1:
        return 3
    return 0


def _skills_score(parsed_resume: dict[str, Any]) -> int:
    skills = _get_skill_items(parsed_resume)
    if not skills:
        return 0

    total_tokens = 0
    non_empty_categories = 0
    for item in skills:
        tokens = _get_text_items(item.get("skills"))
        total_tokens += len(tokens)
        if tokens:
            non_empty_categories += 1

    if total_tokens >= 10 and non_empty_categories >= 2:
        return 8
    if total_tokens >= 5:
        return 5
    if total_tokens >= 1:
        return 2
    return 0


def _action_bullet_score(parsed_resume: dict[str, Any]) -> int:
    bullets = _all_resume_bullets(parsed_resume)
    if not bullets:
        return 0

    action_bullets = sum(1 for bullet in bullets if ACTION_VERB_RE.search(bullet))
    return _score_ratio(action_bullets / len(bullets), 10, 0.7, 0.4, 0.2)


def _quantified_impact_score(parsed_resume: dict[str, Any]) -> int:
    bullets = _all_resume_bullets(parsed_resume)
    if not bullets:
        return 0

    quantified_bullets = sum(1 for bullet in bullets if QUANTIFIED_IMPACT_RE.search(bullet))
    ratio = quantified_bullets / len(bullets)

    if quantified_bullets >= 3 or ratio >= 0.5:
        return 10
    if quantified_bullets >= 2 or ratio >= 0.3:
        return 7
    if quantified_bullets >= 1:
        return 4
    return 0


def _length_score(token_count: int) -> int:
    if token_count < 40:
        return 0
    if token_count <= 1200:
        return 10
    if token_count <= 1800:
        return 6
    return 2


def _parse_confidence_score(parsed_resume: dict[str, Any]) -> int:
    meta = parsed_resume.get("meta")
    if not isinstance(meta, dict):
        return 0

    confidence = meta.get("parse_confidence")
    warnings = _get_text_items(meta.get("warnings"))
    if not isinstance(confidence, (int, float)):
        return 0

    score = 0
    if confidence >= 0.9:
        score = 5
    elif confidence >= 0.75:
        score = 4
    elif confidence >= 0.5:
        score = 2
    elif confidence > 0:
        score = 1

    if warnings and confidence < 0.75:
        score = max(0, score - 1)
    return score


def _layout_penalty(parsed_resume: dict[str, Any]) -> int:
    layout_hints = parsed_resume.get("layout_hints")
    if not isinstance(layout_hints, dict):
        return 0

    penalty = 0
    if layout_hints.get("likely_two_column") == "yes":
        penalty += 4
    if layout_hints.get("tables_or_textboxes_suspected") == "yes":
        penalty += 5
    if layout_hints.get("scanned_or_image_pdf") == "yes":
        penalty += 8
    return penalty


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
    - Contact quality: 15
    - Expected sections present (experience, education, skills): 10
    - Experience date completeness: 12
    - Experience completeness: 12
    - Projects quality/presence: 8
    - Skills density/completeness: 8
    - Action-oriented bullets: 10
    - Quantified impact: 10
    - Reasonable length: 10
    - Parse confidence: 5
    - ATS-risk layout penalty: up to -17
    - Placeholder text penalty: up to -10
    """
    parsed_resume = analysis_payload.get("parsed_resume")
    if not isinstance(parsed_resume, dict):
        parsed_resume = {}

    corpus = " ".join(_flatten_strings(parsed_resume))
    token_count = len(re.findall(r"\b\w+\b", corpus))

    # 1) Contact quality (15)
    contact = parsed_resume.get("contact") if isinstance(parsed_resume, dict) else {}
    contact_score = _contact_score(contact, corpus)

    # 2) Expected sections (10)
    section_score = _section_score(parsed_resume)

    # 3) Date completeness (12)
    date_score = _date_completeness_score(parsed_resume)

    # 4) Experience completeness (12)
    experience_score = _experience_completeness_score(parsed_resume)

    # 5) Projects (8)
    project_score = _project_score(parsed_resume)

    # 6) Skills density (8)
    skills_score = _skills_score(parsed_resume)

    # 7) Action-oriented bullet quality (10)
    action_score = _action_bullet_score(parsed_resume)

    # 8) Quantified impact (10)
    quantified_score = _quantified_impact_score(parsed_resume)

    # 9) Reasonable length (10)
    length_score = _length_score(token_count)

    # 10) Parse confidence (5)
    parse_score = _parse_confidence_score(parsed_resume)

    # ATS-risk penalty
    layout_penalty = _layout_penalty(parsed_resume)

    # Placeholder penalty (-10 max)
    placeholder_hits = len(PLACEHOLDER_RE.findall(corpus))
    placeholder_penalty = min(10, placeholder_hits * 5)
    print(
        "Literacy score breakdown: "
        f"contact={contact_score}, sections={section_score}, dates={date_score}, "
        f"experience={experience_score}, projects={project_score}, skills={skills_score}, "
        f"action={action_score}, quantified={quantified_score}, length={length_score}, "
        f"parse={parse_score}, layout_penalty={layout_penalty}, "
        f"placeholder_penalty={placeholder_penalty}"
    )
    final_score = (
        contact_score
        + section_score
        + date_score
        + experience_score
        + project_score
        + skills_score
        + action_score
        + quantified_score
        + length_score
        + parse_score
        - layout_penalty
        - placeholder_penalty
    )
    return max(0, min(100, int(final_score)))
