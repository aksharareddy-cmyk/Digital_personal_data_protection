import os
import re

try:
    from presidio_analyzer import AnalyzerEngine, Pattern, PatternRecognizer
except Exception:
    AnalyzerEngine = None
    Pattern = None
    PatternRecognizer = None

analyzer = None


def _get_analyzer():
    global analyzer
    if analyzer is not None:
        return analyzer
    if AnalyzerEngine is None:
        return None

    analyzer = AnalyzerEngine()

    recognizers = [
        (
            "INDIA_AADHAAR",
            Pattern("aadhaar_pattern", r"\b(?:\d{4}\s?\d{4}\s?\d{4})\b", 0.85),
        ),
        (
            "INDIA_PAN",
            Pattern("pan_pattern", r"\b[A-Z]{5}[0-9]{4}[A-Z]\b", 0.85),
        ),
        (
            "INDIA_UPI",
            Pattern("upi_pattern", r"\b[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{2,64}\b", 0.85),
        ),
        (
            "INDIA_VOTER_ID",
            Pattern("voter_pattern", r"\b[A-Z]{3}[0-9]{7}\b", 0.85),
        ),
        (
            "INDIA_PASSPORT",
            Pattern("passport_pattern", r"\b[A-Z][0-9]{7}\b", 0.85),
        ),
        (
            "INDIA_DRIVING_LICENCE",
            Pattern("dl_pattern", r"\b[A-Z]{2}[ -]?[0-9]{2}[ -]?[0-9]{4}[ -]?[0-9]{7}\b", 0.85),
        ),
    ]

    for entity, pattern in recognizers:
        analyzer.registry.add_recognizer(
            PatternRecognizer(supported_entity=entity, patterns=[pattern])
        )

    return analyzer


def detect_presidio_pii(text):
    if os.getenv("PRESIDIO_ENABLED", "0") != "1":
        patterns = {
            "INDIA_AADHAAR": r"\b(?:\d{4}\s?\d{4}\s?\d{4})\b",
            "INDIA_PAN": r"\b[A-Z]{5}[0-9]{4}[A-Z]\b",
            "INDIA_UPI": r"\b[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{2,64}(?![a-zA-Z0-9.])\b",
            "INDIA_VOTER_ID": r"\b[A-Z]{3}[0-9]{7}\b",
            "INDIA_PASSPORT": r"\b[A-Z][0-9]{7}\b",
            "INDIA_DRIVING_LICENCE": r"\b[A-Z]{2}[ -]?[0-9]{2}[ -]?[0-9]{4}[ -]?[0-9]{7}\b",
        }
        output = []
        for entity, pattern in patterns.items():
            for match in re.finditer(pattern, text):
                output.append(
                    {
                        "type": entity,
                        "start": match.start(),
                        "end": match.end(),
                        "score": 0.85,
                        "value": match.group(),
                    }
                )
        return output

    engine = _get_analyzer()
    if engine is None:
        return []

    allowed_entities = {
        "PERSON",
        "EMAIL_ADDRESS",
        "PHONE_NUMBER",
        "INDIA_AADHAAR",
        "INDIA_PAN",
        "INDIA_UPI",
        "INDIA_VOTER_ID",
        "INDIA_PASSPORT",
        "INDIA_DRIVING_LICENCE",
    }

    try:
        results = engine.analyze(text=text, language="en")
    except Exception:
        return []

    output = []
    for item in results:
        if item.entity_type in allowed_entities:
            output.append(
                {
                    "type": item.entity_type,
                    "start": item.start,
                    "end": item.end,
                    "score": round(item.score, 2),
                    "value": text[item.start:item.end],
                }
            )

    return output
