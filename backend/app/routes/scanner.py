from datetime import datetime, timedelta
import tempfile

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel
from weasyprint import HTML

from app.auth import USERS, create_access_token, require_role
from app.database.db import SessionLocal
from app.database.models import AuditLog, Breach, Consent, ScanHistory, UserRequest
from app.scanners.llm_scanner import detect_contextual_pii
from app.scanners.ner_scanner import detect_ner_entities
from app.scanners.pii_scanner import (
    classify_data,
    detect_aadhaar,
    detect_dl,
    detect_email,
    detect_mobile,
    detect_pan,
    detect_passport,
    detect_upi,
    detect_voter,
    mask_text,
)
from app.scanners.presidio_scanner import detect_presidio_pii
from app.utils.file_reader import read_pdf, read_txt

try:
    from app.tasks import async_scan_text
except ModuleNotFoundError:
    from app.task import async_scan_text


router = APIRouter()


class LoginRequest(BaseModel):
    username: str
    password: str


class ScanRequest(BaseModel):
    text: str


class ConsentRequest(BaseModel):
    user_name: str
    purpose: str
    status: str
    expiry_date: str | None = None


class UserRequestModel(BaseModel):
    user_name: str
    request_type: str
    status: str = "Pending"


class BreachRequest(BaseModel):
    title: str
    description: str
    severity: str
    status: str = "Open"


def _db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _audit(db, action, details):
    db.add(AuditLog(action=action, details=details))


def _scan_payload(text):
    aadhaar = detect_aadhaar(text)
    pan = detect_pan(text)
    mobile = detect_mobile(text)
    email = detect_email(text)
    upi = detect_upi(text)
    voter = detect_voter(text)
    passport = detect_passport(text)
    driving_license = detect_dl(text)
    llm_pii = detect_contextual_pii(text)

    return {
        "masked_text": mask_text(text),
        "llm_pii": llm_pii,
        "presidio_pii": detect_presidio_pii(text),
        "ner_entities": detect_ner_entities(text),
        "aadhaar": aadhaar,
        "pan": pan,
        "mobile": mobile,
        "email": email,
        "upi": upi,
        "voter": voter,
        "passport": passport,
        "driving_license": driving_license,
        "classification": classify_data(
            aadhaar,
            pan,
            mobile,
            email,
            upi,
            voter,
            passport,
            driving_license,
            llm_pii,
        ),
    }


def _deadline_state(created_at, hours):
    remaining = round(hours - ((datetime.utcnow() - created_at).total_seconds() / 3600), 1)
    if remaining <= 0:
        return 0, "OVERDUE"
    if remaining <= 24:
        return remaining, "48H WARNING"
    return remaining, "ACTIVE"


@router.post("/login")
def login(request: LoginRequest):
    user = USERS.get(request.username)
    if not user or user["password"] != request.password:
        raise HTTPException(status_code=401, detail="Invalid username or password")

    token = create_access_token({"sub": request.username, "role": user["role"]})
    return {"access_token": token, "token_type": "bearer", "role": user["role"]}


@router.post("/scan")
def scan(
    request: ScanRequest,
    db=Depends(_db),
    _role: str = Depends(require_role("scan")),
):
    payload = _scan_payload(request.text)
    db.add(
        ScanHistory(
            original_text=request.text,
            masked_text=payload["masked_text"],
            classification=", ".join(payload["classification"]),
        )
    )
    _audit(db, "SCAN", f"PII scan completed with {len(payload['classification'])} DPDP categories")
    db.commit()
    return payload


@router.post("/upload")
async def upload_file(file: UploadFile = File(...), db=Depends(_db)):
    name = (file.filename or "").lower()
    if name.endswith(".txt"):
        text = read_txt(file)
    elif name.endswith(".pdf"):
        text = read_pdf(file)
    else:
        raise HTTPException(status_code=400, detail="Only TXT and PDF files are supported")

    payload = _scan_payload(text)
    db.add(
        ScanHistory(
            original_text=f"Uploaded file: {file.filename}",
            masked_text=payload["masked_text"],
            classification=", ".join(payload["classification"]),
        )
    )
    _audit(db, "UPLOAD_SCAN", f"{file.filename} scanned")
    db.commit()
    return payload


@router.get("/history")
def get_history(db=Depends(_db)):
    return db.query(ScanHistory).order_by(ScanHistory.created_at.desc()).all()


@router.delete("/history/{scan_id}")
def delete_history(scan_id: int, db=Depends(_db)):
    scan = db.query(ScanHistory).filter(ScanHistory.id == scan_id).first()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
    db.delete(scan)
    _audit(db, "SCAN_DELETE", f"Deleted scan #{scan_id}")
    db.commit()
    return {"message": "Deleted Successfully"}


@router.post("/consent")
def create_consent(
    request: ConsentRequest,
    db=Depends(_db),
    _role: str = Depends(require_role("consent")),
):
    consent = Consent(
        user_name=request.user_name,
        purpose=request.purpose,
        status=request.status,
        expiry_date=request.expiry_date or "",
    )
    db.add(consent)
    _audit(db, "CONSENT", f"{request.user_name} consent recorded for {request.purpose}")
    db.commit()
    return {"message": "Consent Saved Successfully"}


@router.get("/consent")
def get_consents(db=Depends(_db)):
    return db.query(Consent).order_by(Consent.created_at.desc()).all()


@router.put("/consent/{consent_id}/withdraw")
def withdraw_consent(consent_id: int, db=Depends(_db)):
    consent = db.query(Consent).filter(Consent.id == consent_id).first()
    if not consent:
        raise HTTPException(status_code=404, detail="Consent not found")
    consent.status = "Withdrawn"
    _audit(db, "CONSENT_WITHDRAW", f"{consent.user_name} consent withdrawn")
    db.commit()
    return {"message": "Consent Withdrawn Successfully"}


@router.post("/rights")
def create_request(request: UserRequestModel, db=Depends(_db)):
    rights_request = UserRequest(
        user_name=request.user_name,
        request_type=request.request_type,
        status=request.status,
    )
    db.add(rights_request)
    _audit(db, "RIGHTS_REQUEST", f"{request.user_name} submitted {request.request_type}")
    db.commit()
    return {"message": "Request Created"}


@router.get("/rights")
def get_requests(db=Depends(_db)):
    result = []
    for item in db.query(UserRequest).order_by(UserRequest.created_at.desc()).all():
        remaining, state = _deadline_state(item.created_at, 72)
        result.append(
            {
                "id": item.id,
                "user_name": item.user_name,
                "request_type": item.request_type,
                "status": item.status,
                "created_at": item.created_at,
                "remaining_hours": remaining,
                "deadline_state": state,
            }
        )
    return result


@router.post("/breach")
def create_breach(
    request: BreachRequest,
    db=Depends(_db),
    _role: str = Depends(require_role("breach")),
):
    breach = Breach(
        title=request.title,
        description=request.description,
        severity=request.severity,
        status=request.status,
    )
    db.add(breach)
    _audit(db, "BREACH", f"{request.title} breach logged")
    db.commit()
    return {"message": "Breach Saved Successfully"}


@router.get("/breach")
def get_breaches(db=Depends(_db)):
    result = []
    for item in db.query(Breach).order_by(Breach.created_at.desc()).all():
        remaining, state = _deadline_state(item.created_at, 72)
        result.append(
            {
                "id": item.id,
                "title": item.title,
                "description": item.description,
                "severity": item.severity,
                "status": item.status,
                "created_at": item.created_at,
                "remaining_hours": remaining,
                "state": state,
            }
        )
    return result


@router.get("/analytics")
def analytics(db=Depends(_db)):
    now = datetime.now()
    total_scans = db.query(ScanHistory).count()
    total_consents = db.query(Consent).count()
    total_requests = db.query(UserRequest).count()
    total_breaches = db.query(Breach).count()
    pending_requests = db.query(UserRequest).filter(UserRequest.status == "Pending").count()
    open_breaches = db.query(Breach).filter(Breach.status == "Open").count()

    expired_consents = 0
    consent_expiries_approaching = 0
    for item in db.query(Consent).all():
        if not item.expiry_date:
            continue
        try:
            expiry = datetime.strptime(item.expiry_date, "%Y-%m-%d")
        except ValueError:
            continue
        if expiry < now:
            expired_consents += 1
        elif expiry <= now + timedelta(days=7):
            consent_expiries_approaching += 1

    compliance_score = max(
        0,
        100
        - (expired_consents * 5)
        - (pending_requests * 3)
        - (open_breaches * 10)
        - (consent_expiries_approaching * 2),
    )

    return {
        "total_scans": total_scans,
        "total_consents": total_consents,
        "total_requests": total_requests,
        "total_breaches": total_breaches,
        "expired_consents": expired_consents,
        "consent_expiries_approaching": consent_expiries_approaching,
        "pending_requests": pending_requests,
        "open_breaches": open_breaches,
        "compliance_score": compliance_score,
    }


@router.get("/report")
def generate_report(
    db=Depends(_db),
    _role: str = Depends(require_role("report")),
):
    metrics = analytics(db)
    html_content = f"""
    <html>
      <head>
        <style>
          body {{ font-family: Arial, sans-serif; padding: 30px; color: #172033; }}
          h1 {{ color: #0f4c81; }}
          table {{ width: 100%; border-collapse: collapse; margin-top: 20px; }}
          th, td {{ border: 1px solid #cbd5e1; padding: 10px; text-align: left; }}
          th {{ background-color: #eef6ff; }}
          .note {{ margin-top: 24px; font-size: 12px; color: #475569; }}
        </style>
      </head>
      <body>
        <h1>DPDP Compliance Report</h1>
        <p>Generated for internal review and submission preparation under India's Digital Personal Data Protection Act, 2023.</p>
        <table>
          <tr><th>Metric</th><th>Value</th></tr>
          <tr><td>Total Scans</td><td>{metrics["total_scans"]}</td></tr>
          <tr><td>Total Consents</td><td>{metrics["total_consents"]}</td></tr>
          <tr><td>Total Rights Requests</td><td>{metrics["total_requests"]}</td></tr>
          <tr><td>Total Breaches</td><td>{metrics["total_breaches"]}</td></tr>
          <tr><td>Open Breaches</td><td>{metrics["open_breaches"]}</td></tr>
          <tr><td>Expired Consents</td><td>{metrics["expired_consents"]}</td></tr>
          <tr><td>Compliance Score</td><td>{metrics["compliance_score"]}%</td></tr>
        </table>
        <p class="note">Includes audit-backed platform records for consent, rights requests, scans, and breach response workflows.</p>
      </body>
    </html>
    """

    temp_pdf = tempfile.NamedTemporaryFile(delete=False, suffix=".pdf")
    HTML(string=html_content).write_pdf(temp_pdf.name)
    return FileResponse(
        temp_pdf.name,
        media_type="application/pdf",
        filename="DPDP_Compliance_Report.pdf",
    )


@router.delete("/retention-cleanup")
def retention_cleanup(db=Depends(_db)):
    deleted = 0
    for item in db.query(Consent).all():
        if not item.expiry_date:
            continue
        try:
            expiry = datetime.strptime(item.expiry_date, "%Y-%m-%d")
        except ValueError:
            continue
        if expiry < datetime.now():
            db.delete(item)
            deleted += 1
    _audit(db, "RETENTION_CLEANUP", f"{deleted} expired consent records deleted")
    db.commit()
    return {"message": f"{deleted} expired consents deleted"}


@router.get("/audit")
def get_audit_logs(
    db=Depends(_db),
    _role: str = Depends(require_role("audit")),
):
    return db.query(AuditLog).order_by(AuditLog.created_at.desc()).all()


@router.post("/scan-async")
def scan_async(request: ScanRequest):
    task = async_scan_text.delay(request.text)
    return {"message": "Scan job submitted successfully", "task_id": task.id}
