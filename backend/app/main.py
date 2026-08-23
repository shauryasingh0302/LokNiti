from contextlib import asynccontextmanager
from datetime import UTC, datetime

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.api.router import api_router
from app.core.config import get_settings

settings = get_settings()


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Initialize database, cache, task queues, and integration clients here.
    yield


app = FastAPI(
    title=settings.app_name,
    description=(
        "API for LokNiti's citizen challenge intake, academic collaboration, "
        "milestone funding, field verification, and public impact reporting."
    ),
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/", tags=["System"])
def root() -> dict[str, str]:
    return {
        "name": settings.app_name,
        "status": "running",
        "documentation": "/docs",
        "health": "/health",
        "api": settings.api_v1_prefix,
    }


@app.get("/health", tags=["System"])
def health() -> dict[str, str]:
    return {"status": "healthy", "service": settings.app_name, "timestamp": datetime.now(UTC).isoformat()}


@app.get("/ready", tags=["System"])
def readiness() -> dict[str, bool]:
    try:
        from app.db import SessionLocal
        with SessionLocal() as session:
            session.execute(text("SELECT 1"))
        return {"ready": True, "database": True}
    except Exception:
        return {"ready": False, "database": False}


app.include_router(api_router, prefix=settings.api_v1_prefix)
