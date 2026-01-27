import json
import re
from typing import Any, Dict, List

# parse a single JSON chunk?
def _extract_json(text: str) -> str:
    text = text.strip() # whitespace

    # Pure JSON
    try:
        json.loads(text)
        return text
    except json.JSONDecodeError: # if no keep going
        pass

    # Else: Looking for first object
    m = re.search(r"\{.*\}", text, flags=re.DOTALL) # skip to json
    if not m:
        raise ValueError("Could not find a JSON object in the model output.")
    return m.group(0)

# Standardize the JSON Output
def normalize_feedback(data: Dict[str, Any]) -> Dict[str, Any]:
    def as_list(x) -> List[str]:
        if isinstance(x, list): # lists (rids whitespace, all strings)
            return [str(i).strip() for i in x if str(i).strip()]
        return []
    # refer to test-gemini request (string, strip, limit to 5, gets)
    overall = str(data.get("overall_assessment", "")).strip()
    strengths = as_list(data.get("strengths"))[:5]
    weaknesses = as_list(data.get("weaknesses"))[:5]
    suggestions = as_list(data.get("suggestions"))
    rb = data.get("rewritten_bullet") or {}
    original = str(rb.get("original", "")).strip()
    improved = str(rb.get("improved", "")).strip()
    return {
        "overall_assessment": overall,
        "strengths": strengths,
        "weaknesses": weaknesses,
        "suggestions": suggestions,
        "rewritten_bullet": {
            "original": original,
            "improved": improved,
        },
    }

def parse_gemini_feedback(text: str) -> Dict[str, Any]:
    json_str = _extract_json(text) # attempt to parse
    data = json.loads(json_str) # json to python ob
    if not isinstance(data, dict):
        raise ValueError("Expected a JSON object at the top level.")
    return normalize_feedback(data)
