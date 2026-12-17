from uuid import uuid4

from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError
from starlette.middleware.base import RequestResponseEndpoint

from app.accounts import router as accounts_router
from app.auth import DatabaseNotConfigured
from app.auth_routes import router
from app.cms_routes import router as cms_router
from app.order_routes import router as order_router

app = FastAPI(title="Warung Bali Sangeh")
app.include_router(router)
app.include_router(order_router)
app.include_router(cms_router)
app.include_router(accounts_router)


@app.middleware("http")
async def response_headers(
    request: Request, call_next: RequestResponseEndpoint
) -> Response:
    response = await call_next(request)
    response.headers["X-Request-ID"] = str(uuid4())
    if request.url.path.startswith(("/api/v1/auth/", "/api/v1/admin/")):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.exception_handler(DatabaseNotConfigured)
@app.exception_handler(SQLAlchemyError)
async def database_error(request: Request, exc: Exception) -> JSONResponse:
    return JSONResponse(
        status_code=503, content={"detail": "Layanan data belum tersedia."}
    )


@app.exception_handler(RequestValidationError)
async def invalid_input(request: Request, exc: RequestValidationError) -> JSONResponse:
    # Jangan pantulkan data formulir, termasuk kata sandi.
    return JSONResponse(
        status_code=422, content={"detail": "Data permintaan tidak valid."}
    )


@app.get("/api/v1/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
