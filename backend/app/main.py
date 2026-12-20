from contextlib import asynccontextmanager, closing
from backend.app.database.database import get_connection
from pathlib import Path
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.api.routes import router
from backend.app.api.runs import router as runs_router
from backend.app.api.evaluation import router as evaluation_router
from backend.app.config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    # This local app runs one server process. Its in-memory jobs cannot survive a restart.
    with closing(get_connection()) as connection, connection:
        connection.execute(
            "UPDATE research_runs SET status='failed', critique=? "
            "WHERE status IN ('queued','running')",
            ("Server restarted before completion. Retry to start a new run.",),
        )
    yield


app = FastAPI(
    lifespan=lifespan,
    title=settings.app_name,
    version="0.1.0",
    description="Multi-Agent Research and Report Generation System",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(router)
app.include_router(runs_router)
app.include_router(evaluation_router)


@app.get("/")
def root():
    return {
        "project": settings.app_name,
        "status": "running",
        "version": "0.1.0",
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "environment": settings.app_env,
        "llm": {
            "provider": "Google Gemini",
            "model": settings.llm_model,
            "configured": bool(settings.gemini_api_key),
        },
    }

# Keep the existing JSON root and docs available alongside the built UI.
frontend = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if (frontend / "index.html").is_file() and (frontend / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=frontend / "assets"), name="assets")

    @app.get("/workspace", include_in_schema=False)
    def workspace():
        return FileResponse(frontend / "index.html", headers={"Cache-Control": "no-cache"})
