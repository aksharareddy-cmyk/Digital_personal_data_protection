import re

EMAIL_PATTERN = r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}"

PHONE_PATTERN = r"\b\d{10}\b"

AADHAAR_PATTERN = r"\b\d{4}\s\d{4}\s\d{4}\b"

PAN_PATTERN = r"\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b"