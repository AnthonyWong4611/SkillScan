"""Adzuna-based job recommendation service."""

import re
from urllib.parse import urlparse

import requests

GENERIC_ROLE_FALLBACKS = [
    "business analyst",
    "project coordinator",
    "operations analyst",
    "program coordinator",
    "research assistant",
    "customer success manager",
]


class MissingCredentialsError(Exception):
    """Raised when required Adzuna credentials are not configured."""


class ProviderRequestError(Exception):
    """Raised when the upstream provider returns an error."""

    def __init__(self, status, details):
        super().__init__(f"Adzuna request failed ({status})")
        self.status = status
        self.details = details


def normalize_adzuna_item(item):
    apply_url = item.get("redirect_url")
    if not apply_url:
        return None

    company = item.get("company") or {}
    location = item.get("location") or {}

    return {
        "id": str(item.get("id") or item.get("adref") or apply_url),
        "title": item.get("title") or "",
        "company": company.get("display_name") or "Adzuna",
        "location": location.get("display_name") or "",
        "applyUrl": apply_url,
        "source": "adzuna",
        "postedAt": item.get("created"),
        "summary": item.get("description") or "",
        "salaryMin": item.get("salary_min"),
        "salaryMax": item.get("salary_max"),
        "logoUrl": None,
    }


def normalize_text_tokens(text):
    normalized = re.sub(r"[^a-z0-9\s]", " ", (text or "").lower())
    normalized = re.sub(r"\s+", " ", normalized).strip()
    return [token for token in normalized.split(" ") if len(token) >= 3]


def build_adzuna_queries(raw_query, target_roles, role_keywords):
    query = (raw_query or "").strip()
    candidates = []

    if query:
        candidates.append(query[:120])

    if isinstance(target_roles, list):
        for role in target_roles:
            if not isinstance(role, str):
                continue
            cleaned = role.strip().lower()
            if cleaned and cleaned not in candidates:
                candidates.append(cleaned[:80])

    keyword_tokens = []
    if isinstance(role_keywords, list):
        for keyword in role_keywords:
            if isinstance(keyword, str):
                keyword_tokens.extend(normalize_text_tokens(keyword))

    keyword_tokens = list(dict.fromkeys(keyword_tokens))

    if keyword_tokens:
        for role in candidates[:3]:
            combo = f"{role} {' '.join(keyword_tokens[:3])}".strip()
            if combo not in candidates:
                candidates.append(combo[:100])

    for fallback in GENERIC_ROLE_FALLBACKS:
        if fallback not in candidates:
            candidates.append(fallback)

    return candidates[:8]


def score_job(job, target_roles, role_keywords):
    title = (job.get("title") or "").lower()
    summary = (job.get("summary") or "").lower()
    haystack = f"{title} {summary}"
    score = 0

    if isinstance(target_roles, list):
        for role in target_roles:
            if not isinstance(role, str):
                continue
            role_l = role.lower().strip()
            if not role_l:
                continue
            if role_l in title:
                score += 5
            elif role_l in haystack:
                score += 2

    if isinstance(role_keywords, list):
        for keyword in role_keywords:
            if not isinstance(keyword, str):
                continue
            keyword_l = keyword.lower().strip()
            if len(keyword_l) < 3:
                continue
            if keyword_l in haystack:
                score += 1

    return score


def lookup_logo_for_company(company_name, cache):
    key = (company_name or "").strip().lower()
    if not key:
        return None
    if key in cache:
        return cache[key]

    def clean_name(name):
        cleaned = re.sub(r"[^a-z0-9\s]", " ", (name or "").lower())
        cleaned = re.sub(
            r"\b(inc|llc|ltd|corp|corporation|co|company|group|holdings|technologies|technology|systems)\b",
            " ",
            cleaned,
        )
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        return cleaned

    def score_candidate(query_name, candidate_name):
        q_tokens = set(normalize_text_tokens(query_name))
        c_tokens = set(normalize_text_tokens(candidate_name))
        if not q_tokens or not c_tokens:
            return 0
        return len(q_tokens.intersection(c_tokens))

    queries = [company_name]
    cleaned = clean_name(company_name)
    if cleaned and cleaned.lower() != company_name.lower():
        queries.append(cleaned)

    try:
        for query in queries:
            response = requests.get(
                "https://autocomplete.clearbit.com/v1/companies/suggest",
                params={"query": query},
                timeout=5,
            )
            if response.status_code >= 400:
                continue
            payload = response.json()
            if not isinstance(payload, list) or not payload:
                continue

            best = max(
                payload,
                key=lambda item: score_candidate(company_name, item.get("name", "")),
            )
            logo = best.get("logo")
            if logo:
                cache[key] = logo
                return logo
    except Exception:
        pass

    fallback_logo = (
        "https://ui-avatars.com/api/?background=E2E8F0&color=334155&size=128&name="
        + requests.utils.quote(company_name)
    )
    cache[key] = fallback_logo
    return fallback_logo


def domain_from_url(url):
    try:
        parsed = urlparse(url or "")
        host = (parsed.hostname or "").lower()
        if host.startswith("www."):
            host = host[4:]
        return host
    except Exception:
        return ""


def resolve_company_logo_from_apply_url(apply_url, resolve_cache):
    cache_key = (apply_url or "").strip()
    if cache_key in resolve_cache:
        return resolve_cache[cache_key]

    domain = ""
    try:
        response = requests.get(apply_url, allow_redirects=True, timeout=8)
        domain = domain_from_url(response.url)
    except Exception:
        domain = ""

    logo_url = None
    if domain and domain not in ("adzuna.com", "www.adzuna.com"):
        candidate = f"https://logo.clearbit.com/{domain}"
        try:
            check = requests.get(candidate, timeout=5)
            if check.status_code < 400:
                logo_url = candidate
        except Exception:
            logo_url = None

    resolve_cache[cache_key] = logo_url
    return logo_url


def coerce_paging(payload):
    page = int(payload.get("page") or 1)
    results_per_page = int(payload.get("resultsPerPage") or 8)
    results_per_page = max(5, min(10, results_per_page))
    if page < 1:
        page = 1
    return page, results_per_page


def fetch_recommendations(
    *,
    payload,
    adzuna_app_id,
    adzuna_app_key,
    adzuna_country,
):
    if not adzuna_app_id or not adzuna_app_key:
        raise MissingCredentialsError

    query = (payload.get("query") or "").strip()
    location = (payload.get("location") or "").strip()
    target_roles = payload.get("targetRoles") or []
    role_keywords = payload.get("roleKeywords") or []
    page, results_per_page = coerce_paging(payload)

    print(
        f"[jobs] incoming query='{query}' location='{location}' "
        f"page={page} resultsPerPage={results_per_page}"
    )

    base_params = {
        "app_id": adzuna_app_id,
        "app_key": adzuna_app_key,
        "results_per_page": results_per_page,
        "content-type": "application/json",
    }
    if location:
        base_params["where"] = location

    collected_items = []
    seen_ids = set()
    last_error = None
    for attempt_query in build_adzuna_queries(query, target_roles, role_keywords):
        params = {**base_params, "what": attempt_query}
        response = requests.get(
            f"https://api.adzuna.com/v1/api/jobs/{adzuna_country}/search/{page}",
            params=params,
            timeout=20,
        )
        print(
            f"[jobs] adzuna status={response.status_code} "
            f"attempt_query='{attempt_query}'"
        )

        if response.status_code >= 400:
            last_error = {
                "status": response.status_code,
                "details": response.text[:400],
            }
            continue

        payload = response.json()
        attempt_items = payload.get("results", []) if isinstance(payload, dict) else []
        print(f"[jobs] raw results count={len(attempt_items)}")
        if attempt_items:
            for item in attempt_items:
                item_id = str(item.get("id") or item.get("adref") or "")
                if item_id and item_id in seen_ids:
                    continue
                if item_id:
                    seen_ids.add(item_id)
                collected_items.append(item)
            if len(collected_items) >= (results_per_page * 2):
                break

    if not collected_items and last_error is not None:
        raise ProviderRequestError(last_error["status"], last_error["details"])

    normalized = []
    for item in collected_items:
        job = normalize_adzuna_item(item)
        if job:
            normalized.append(job)

    normalized.sort(
        key=lambda job: score_job(job, target_roles, role_keywords),
        reverse=True,
    )
    normalized = normalized[:results_per_page]

    logo_cache = {}
    redirect_logo_cache = {}
    for job in normalized:
        job["logoUrl"] = resolve_company_logo_from_apply_url(
            job.get("applyUrl"),
            redirect_logo_cache,
        ) or lookup_logo_for_company(job.get("company"), logo_cache)

    print(f"[jobs] normalized count={len(normalized)}")
    if normalized:
        sample = normalized[0]
        print(
            "[jobs] sample "
            f"title='{sample.get('title')}' "
            f"company='{sample.get('company')}' "
            f"applyUrl='{sample.get('applyUrl')}'"
        )
    else:
        print("[jobs] normalized list is empty")

    return normalized

