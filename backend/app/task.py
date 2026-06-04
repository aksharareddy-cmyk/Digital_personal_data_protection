try:
    from app.celery_worker import celery_app
except ModuleNotFoundError:
    from app.utils.celery_worker import celery_app
from app.scanners.pii_scanner import (
    detect_aadhaar,
    detect_pan,
    detect_mobile,
    detect_email,
    detect_upi,
    detect_voter,
    detect_passport,
    detect_dl,
    mask_text,
)

@celery_app.task
def async_scan_text(text):

    return {
        "masked_text": mask_text(text),
        "aadhaar": detect_aadhaar(text),
        "pan": detect_pan(text),
        "mobile": detect_mobile(text),
        "email": detect_email(text),
        "upi": detect_upi(text),
        "voter": detect_voter(text),
        "passport": detect_passport(text),
        "driving_license": detect_dl(text),
    }
