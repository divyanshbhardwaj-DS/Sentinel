from contextlib import asynccontextmanager
import asyncio
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from app.api.init import router as init_router, _active_tasks
from app.api.feed import router as feed_router
from app.storage.database import database
from app.services.autonomous import autonomous_cycle
from app.config import settings

@asynccontextmanager
async def lifespan(app):
    for row in database.list_agents():
        if row["active"]:
            _active_tasks[row["id"]]=asyncio.create_task(autonomous_cycle(row["id"]))
    yield
    for task in _active_tasks.values():
        task.cancel()
    _active_tasks.clear()

app=FastAPI(title="Autonomous AI Editorial Agent",version="2.0.0",lifespan=lifespan)
app.add_middleware(CORSMiddleware,allow_origins=settings.cors_origins,
                   allow_credentials=True,allow_methods=["*"],allow_headers=["*"])
app.include_router(init_router)
app.include_router(feed_router)

@app.get("/health")
def health(): return {"status":"ok"}

# If the frontend has been built (`npm run build` -> frontend/dist), serve it
# from this same process/port. That means one deployable service handles
# both the required /api/agent/* endpoints and the dashboard UI, so there's
# no separate frontend host, no cross-origin setup, and nothing extra to
# keep alive. If dist/ doesn't exist (e.g. backend-only deploys), fall back
# to the plain JSON root that was here before, so nothing breaks.
_FRONTEND_DIST = Path(__file__).resolve().parents[1] / "frontend" / "dist"

if _FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=_FRONTEND_DIST / "assets"), name="assets")

    @app.get("/")
    def home():
        return FileResponse(_FRONTEND_DIST / "index.html")

    # SPA fallback: any non-API, non-file path (client-side sidebar routes,
    # a browser refresh on a deep link, etc.) still returns index.html so
    # the React router in the browser can take over.
    @app.get("/{full_path:path}")
    def spa_fallback(full_path: str):
        candidate = _FRONTEND_DIST / full_path
        if candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(_FRONTEND_DIST / "index.html")
else:
    @app.get("/")
    def home(): return {"message":"Autonomous AI Editorial Agent API is running"}
