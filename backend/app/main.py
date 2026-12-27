import os
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware

from app.database import SessionLocal, engine
from app.models import Base
from app.routers import auth, kitchen, menu, orders, reports
from app.seed import seed_initial_data

cors_raw = os.getenv("CORS_ORIGINS", "http://localhost:5175,http://127.0.0.1:5175")
cors_origins = [origin.strip() for origin in cors_raw.split(",") if origin.strip()]

app = FastAPI(
    title="Cafe POS API",
    version="0.1.0",
    description="Backend API for Cafe POS system",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "cafe-pos-backend",
        "tables_defined": sorted(Base.metadata.tables.keys()),
    }


from .routers import uploads
from .routers import shifts
from .routers import settings
from .routers import ws_kitchen
app.include_router(auth.router)
app.include_router(ws_kitchen.router)
app.include_router(settings.router)
app.include_router(shifts.router)
app.include_router(menu.router)
app.include_router(orders.router)
app.include_router(kitchen.router)
app.include_router(reports.router)
from .routers import users
app.include_router(users.router)

app.include_router(uploads.router)
os.makedirs("/app/uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="/app/uploads"), name="uploads")
