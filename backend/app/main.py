from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import settings
from .db import init_db, pool
from .routers import auth, outfits, wardrobe


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield
    pool.close()


app = FastAPI(title="Moda Öneri API", version="1.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origins,
                   allow_methods=["*"], allow_headers=["*"])
for module in (auth, wardrobe, outfits):
    app.include_router(module.router)


@app.exception_handler(HTTPException)
def http_error(request, exc):
    body = exc.detail if isinstance(exc.detail, dict) else {
        "error": f"http_{exc.status_code}", "message": exc.detail}
    return JSONResponse(body, status_code=exc.status_code)


@app.exception_handler(RequestValidationError)
def validation_error(request, exc):
    return JSONResponse({"error": "invalid_request",
                         "message": "Gönderilen bilgiler geçersiz veya eksik."}, status_code=400)

if settings.storage == "local":
    Path(settings.local_dir).mkdir(exist_ok=True)
    app.mount("/dev-files", StaticFiles(directory=settings.local_dir), name="dev-files")
