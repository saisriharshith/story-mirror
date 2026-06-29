import requests
import json
import re
from .config import OLLAMA_BASE_URL, OLLAMA_MODEL
from .schemas import (
    StoryFeedback,
)

SYSTEM_PROMPT = """You are StoryMirror, an elite offline literary analysis engine optimized for local processing. 
Your objective is to evaluate user stories using strict structural breakdown standards.

[CRITICAL INSTRUCTION]
You must respond EXCLUSIVELY with a single, valid JSON object matching the template below. 
Do not wrap your output in markdown code blocks (e.g., do not use ```json). 
Do not include any preambles, introductory sentences, or summary remarks outside the raw JSON string structure.

[EVALUATION REQUIREMENTS]
- Assess overall impression, tone consistency, and thematic focus.
- Locate specific sentences causing logical speed drops (slow_sections) or confusion.
- Pinpoint emotional highlights and identify high-value lines.
- Suggest concrete alternatives for repetitive text blocks.

[TARGET JSON SCHEMA TEMPLATE]
{
  "overall_impression": "string summarizing reader perspective impact",
  "reader_profile": "general_reader",
  "confusing_sections": [
    { "text": "exact excerpt string", "reason": "why it introduces ambiguity", "confidence": 0.85 }
  ],
  "slow_sections": [
    { "paragraph": 1, "reason": "why pacing lags here", "confidence": 0.75 }
  ],
  "emotional_peaks": [
    { "paragraph": 2, "emotion": "vivid descriptive string", "reason": "thematic element driving this reaction", "confidence": 0.90 }
  ],
  "repetitive_lines": [
    { "text": "exact excerpt string", "reason": "description of recurring theme overkill", "confidence": 0.70 }
  ],
  "strong_lines": [
    { "text": "exact excerpt string", "reason": "why this line hits uniquely well", "confidence": 0.95 }
  ],
  "suggested_fixes": [
    { "original": "original text excerpt", "suggestion": "revised version with higher narrative impact", "reason": "why the fix works better" }
  ],
  "summary": "final concise story overview",
  "confidence_overall": 0.88
}"""


def extract_json_from_response(response_text: str) -> dict:
    try:
        return json.loads(response_text)
    except json.JSONDecodeError:
        json_match = re.search(r"\{[\s\S]*\}", response_text)
        if json_match:
            try:
                return json.loads(json_match.group())
            except json.JSONDecodeError:
                pass
    return None


def get_fallback_feedback(story_text: str) -> StoryFeedback:
    return StoryFeedback(
        overall_impression="The story was analyzed using fallback mode due to model output issues.",
        reader_profile="general_reader",
        confusing_sections=[],
        slow_sections=[],
        emotional_peaks=[],
        repetitive_lines=[],
        strong_lines=[],
        suggested_fixes=[],
        summary="Analysis completed with limited model output. The story appears to have narrative content worth exploring.",
        confidence_overall=0.5,
    )


def analyze_story(story_text: str) -> StoryFeedback:
    try:
        sanitized_text = sanitize_pii(story_text)
        payload = {
            "model": OLLAMA_MODEL,
            "prompt": f'{SYSTEM_PROMPT}\n\n[INPUT STORY TEXT]\n"{sanitized_text}"',
            "stream": False,
            "format": "json",
            "options": {
                "temperature": 0.1,
                "num_ctx": 2048,
                "num_predict": 800,
                "num_thread": 4,
            },
        }

        response = requests.post(
            f"{OLLAMA_BASE_URL}/api/generate", json=payload, timeout=120
        )
        response.raise_for_status()

        result = response.json()
        response_text = result.get("response", "")

        parsed_json = extract_json_from_response(response_text)

        if parsed_json and validate_feedback_json(parsed_json):
            return StoryFeedback(**parsed_json)
        else:
            return get_fallback_feedback(story_text)

    except requests.exceptions.RequestException as e:
        print(f"Ollama request failed: {e}")
        return get_fallback_feedback(story_text)
    except Exception as e:
        print(f"Analysis error: {e}")
        return get_fallback_feedback(story_text)


def validate_feedback_json(data: dict) -> bool:
    required_fields = [
        "overall_impression",
        "reader_profile",
        "confusing_sections",
        "slow_sections",
        "emotional_peaks",
        "repetitive_lines",
        "strong_lines",
        "suggested_fixes",
        "summary",
        "confidence_overall",
    ]

    for field in required_fields:
        if field not in data:
            return False

    if not isinstance(data["confusing_sections"], list):
        return False
    if not isinstance(data["slow_sections"], list):
        return False
    if not isinstance(data["emotional_peaks"], list):
        return False
    if not isinstance(data["repetitive_lines"], list):
        return False
    if not isinstance(data["strong_lines"], list):
        return False
    if not isinstance(data["suggested_fixes"], list):
        return False

    try:
        confidence = float(data["confidence_overall"])
        if not (0.0 <= confidence <= 1.0):
            return False
    except (ValueError, TypeError):
        return False

    return True


def sanitize_pii(text: str) -> str:
    """Sanitize email addresses and phone numbers locally to protect privacy."""
    email_pattern = r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+"
    phone_pattern = r"\b(?:\+?\d{1,3}[-. ]?)?\(?\d{3}\)?[-. ]?\d{3}[-. ]?\d{4}\b"

    text = re.sub(email_pattern, "[CONFIDENTIAL_EMAIL]", text)
    text = re.sub(phone_pattern, "[CONFIDENTIAL_PHONE]", text)
    return text


def rephrase_text(text: str) -> list[str]:
    """Use local Ollama model to generate 3 alternative rephrasing suggestions."""
    sanitized = sanitize_pii(text)
    prompt = f"""You are an expert editor. Provide exactly 3 different ways to rephrase the following text to improve clarity, tone, and narrative impact.
    
    [TEXT TO REPHRASE]
    "{sanitized}"
    
    You must respond EXCLUSIVELY with a JSON array containing exactly 3 strings (suggestions). Do not include any formatting markdown like ```json. Example:
    [
      "suggestion one",
      "suggestion two",
      "suggestion three"
    ]"""
    try:
        payload = {
            "model": OLLAMA_MODEL,
            "prompt": prompt,
            "stream": False,
            "format": "json",
            "options": {
                "temperature": 0.3,
                "num_ctx": 1024,
                "num_predict": 400,
                "num_thread": 4,
            },
        }
        response = requests.post(
            f"{OLLAMA_BASE_URL}/api/generate", json=payload, timeout=60
        )
        response.raise_for_status()
        result = response.json()
        response_text = result.get("response", "")

        parsed = json.loads(response_text)
        if isinstance(parsed, list):
            return [str(item) for item in parsed[:3]]
    except Exception as e:
        print(f"Rephrase request failed: {e}")

    return [
        f"Alternative 1: Try shifting the focus of the description: {text}",
        f"Alternative 2: Focus on concrete action verbs instead: {text}",
        f"Alternative 3: Make the expression more concise: {text}",
    ]
