from fastapi import APIRouter

router = APIRouter()

@router.get("/")
def consent_home():
    return {"message": "Consent Working"}