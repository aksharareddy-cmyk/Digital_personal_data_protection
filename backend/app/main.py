from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.scanner import router
from app.database.db import engine
from app.database.models import Base

Base.metadata.create_all(bind=engine)

app = FastAPI()

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)

@app.get("/")
def home():
    return {"message": "DPDP Platform Running"}