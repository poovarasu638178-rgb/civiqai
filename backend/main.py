"""
CiviqAI — FastAPI Application Entry Point
"""
import structlog
from contextlib import asynccontextmanager
from dotenv import load_dotenv

# Load environment variables into os.environ
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from config import settings
from models.schemas import HealthResponse
from routers import chat, insights, data, alerts, actions, export

# Configure structured logging
structlog.configure(
    processors=[
        structlog.stdlib.add_log_level,
        structlog.processors.TimeStamper(fmt="iso"),
        structlog.dev.ConsoleRenderer(),
    ]
)
logger = structlog.get_logger()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup / shutdown."""
    api_key_start = settings.gemini_api_key[:8] if settings.gemini_api_key else "NOT_SET"
    logger.info("civiqai_starting", env=settings.app_env, model=settings.gemini_model, api_key_start=api_key_start)
    yield
    logger.info("civiqai_shutdown")


app = FastAPI(
    title="CiviqAI API",
    description="AI-Powered Community Decision Intelligence Platform",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# ── Middleware ───────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(GZipMiddleware, minimum_size=1000)

# ── Routers ──────────────────────────────────────────────────────────────────
app.include_router(chat.router)
app.include_router(insights.router)
app.include_router(data.router)
app.include_router(alerts.router)
app.include_router(actions.router)
app.include_router(export.router)


# ── Health Check ─────────────────────────────────────────────────────────────
@app.get("/health", response_model=HealthResponse, tags=["System"])
async def health():
    """Health check endpoint."""
    from services.bigquery_service import bigquery_service
    bq_status = await bigquery_service.health_check()
    return HealthResponse(
        status="ok",
        version="1.0.0",
        services={
            "gemini": "ok",
            "bigquery": bq_status,
        },
    )


@app.get("/", tags=["System"])
async def root():
    return {
        "name": "CiviqAI API",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health",
    }
