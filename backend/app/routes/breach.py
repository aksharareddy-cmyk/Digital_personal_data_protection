from fastapi import APIRouter

router = APIRouter()

@router.get("/")
def breach_home():
    return {"message": "Breach Working"}