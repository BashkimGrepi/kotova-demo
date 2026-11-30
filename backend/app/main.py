from fastapi import FastAPI, Depends
from app.core.exception_handlers import register_exception_handlers

from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.api.router import api_router
from app.db.session import get_db



app = FastAPI(
    title="kotova",
    description="Smart shift filling assistant",
    version="0.1.0"
)

register_exception_handlers(app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)
app.include_router(api_router)


@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "application": "kotova",
        "version": "0.1.0"
    }

@app.get("/health/db", tags=["Health"])
def database_health(
    db: Session = Depends(get_db),
):
    db.execute(text("SELECT 1"))

    return {
        "status": "ok",
        "database": "connected"
    }