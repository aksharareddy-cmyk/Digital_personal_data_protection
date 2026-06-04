from fastapi import APIRouter

router = APIRouter()

@router.get("/")
def rights_home():
    return {"message": "Rights Working"}