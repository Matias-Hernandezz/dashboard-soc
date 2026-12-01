from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.auth import router as auth_router
from app.routers import analytics, api, incidents, public

app = FastAPI(
    title="Mini-SOC Dashboard API",
    version="0.1.0",
    description="API de solo lectura para métricas del pipeline SOC (tesis).",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list(),
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(public.router)
app.include_router(api.router)
app.include_router(incidents.router)
app.include_router(analytics.router)
