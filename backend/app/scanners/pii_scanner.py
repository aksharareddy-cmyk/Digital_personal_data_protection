import re

AADHAAR_RE = re.compile(r"(?<!\d)(?:\d{4}\s?\d{4}\s?\d{4})(?!\d)")
PAN_RE = re.compile(r"\b[A-Z]{5}[0-9]{4}[A-Z]\b")
UPI_RE = re.compile(r"\b[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{2,64}(?![a-zA-Z0-9.])\b")
VOTER_RE = re.compile(r"\b[A-Z]{3}[0-9]{7}\b")
PASSPORT_RE = re.compile(r"\b[A-Z][0-9]{7}\b")
DL_RE = re.compile(r"\b[A-Z]{2}[ -]?[0-9]{2}[ -]?[0-9]{4}[ -]?[0-9]{7}\b")
MOBILE_RE = re.compile(r"(?<!\d)(?:\+91[\s-]?|91[\s-]?)?[6-9]\d{9}(?!\d)")
EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")


def _unique(matches):
    return list(dict.fromkeys(matches))


def _mask(value, keep_start=2, keep_end=2):
    compact = re.sub(r"\s+", "", value)
    if len(compact) <= keep_start + keep_end:
        return "X" * len(compact)
    suffix = compact[-keep_end:] if keep_end else ""
    return compact[:keep_start] + ("X" * (len(compact) - keep_start - keep_end)) + suffix


def detect_upi(text):
    emails = set(EMAIL_RE.findall(text))
    return [_mask(match, 2, 3) for match in _unique(UPI_RE.findall(text)) if match not in emails]


def detect_passport(text):
    return [_mask(match, 1, 2) for match in _unique(PASSPORT_RE.findall(text))]


def detect_voter(text):
    return [_mask(match, 2, 2) for match in _unique(VOTER_RE.findall(text))]


def detect_dl(text):
    return [_mask(match, 2, 3) for match in _unique(DL_RE.findall(text))]


def detect_aadhaar(text):
    return [_mask(match, 2, 2) for match in _unique(AADHAAR_RE.findall(text))]


def detect_pan(text):
    return [_mask(match, 2, 2) for match in _unique(PAN_RE.findall(text))]


def detect_mobile(text):
    return [_mask(match, 2, 2) for match in _unique(MOBILE_RE.findall(text))]


def detect_email(text):
    masked = []
    for email in _unique(EMAIL_RE.findall(text)):
        username, domain = email.split("@", 1)
        masked.append(_mask(username, 2, 0) + "@" + domain)
    return masked


def mask_text(text):
    text = AADHAAR_RE.sub(lambda m: _mask(m.group(), 2, 2), text)
    text = PAN_RE.sub(lambda m: _mask(m.group(), 2, 2), text)
    text = EMAIL_RE.sub(lambda m: detect_email(m.group())[0], text)
    text = MOBILE_RE.sub(lambda m: _mask(m.group(), 2, 2), text)
    text = UPI_RE.sub(lambda m: _mask(m.group(), 2, 3), text)
    text = VOTER_RE.sub(lambda m: _mask(m.group(), 2, 2), text)
    text = PASSPORT_RE.sub(lambda m: _mask(m.group(), 1, 2), text)
    text = DL_RE.sub(lambda m: _mask(m.group(), 2, 3), text)
    return text

def classify_data(
    aadhaar,
    pan,
    mobile,
    email,
    upi,
    voter,
    passport,
    driving_license,
    llm_pii
):

    categories = []

    if aadhaar or pan or voter or passport or driving_license:
        categories.append("Identity Data")

    if mobile or email:
        categories.append("Contact Data")

    if upi:
        categories.append("Financial Data")

    if llm_pii:
        categories.append("Personal Data")

    return list(set(categories))
