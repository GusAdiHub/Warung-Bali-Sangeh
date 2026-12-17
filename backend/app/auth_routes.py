import os
import secrets
from collections.abc import Callable
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.security import APIKeyCookie
from sqlalchemy import Engine

from app import auth

COOKIE = "__Host-wbs"
router = APIRouter(prefix="/api/v1/auth", tags=["Autentikasi"])
Database = Annotated[Engine, Depends(auth.database)]


def check_origin(request: Request) -> None:
    # Alamat browser yang dipercaya, bukan Host dari permintaan.
    expected = os.getenv("APP_ORIGIN", "http://localhost:3000")
    if not expected or request.headers.get("origin") != expected:
        raise HTTPException(403, "Asal permintaan tidak diizinkan.")


def current_staff(
    request: Request,
    engine: Database,
    token: Annotated[str | None, Depends(APIKeyCookie(name=COOKIE, auto_error=False))],
) -> auth.Staff:
    if not token:
        raise HTTPException(401, "Silakan masuk kembali.")
    staff = auth.identify(engine, token)
    if not staff:
        raise HTTPException(401, "Silakan masuk kembali.")
    if request.method not in {"GET", "HEAD", "OPTIONS"}:
        check_origin(request)
        provided = request.headers.get("x-csrf-token", "")
        if not secrets.compare_digest(provided.encode(), auth.csrf(token).encode()):
            raise HTTPException(403, "Permintaan tidak valid.")
    return staff


Current = Annotated[auth.Staff, Depends(current_staff)]


def require(permission: auth.Permission) -> Callable[[auth.Staff], auth.Staff]:
    def allowed(staff: Current) -> auth.Staff:
        if not staff.allows(permission):
            raise HTTPException(403, "Akses ditolak.")
        return staff

    return allowed


@router.post("/login")
def login(
    body: auth.Credentials, request: Request, response: Response, engine: Database
) -> auth.SessionInfo:
    check_origin(request)
    try:
        result = auth.login(
            engine,
            body,
            request.client.host if request.client else "local",
            request.cookies.get(COOKIE, ""),
        )
    except auth.Limited:
        raise HTTPException(
            429,
            "Terlalu banyak percobaan. Coba lagi dalam satu menit.",
            headers={"Retry-After": "60"},
        ) from None
    if not result:
        raise HTTPException(401, "Nama pengguna atau kata sandi salah.")
    staff, token = result
    response.set_cookie(
        COOKIE,
        token,
        secure=True,
        httponly=True,
        samesite="strict",
        path="/",
        max_age=auth.SESSION_SECONDS,
    )
    return auth.SessionInfo(**staff.model_dump(), csrf_token=auth.csrf(token))


@router.get("/me")
def me(request: Request, staff: Current) -> auth.SessionInfo:
    return auth.SessionInfo(
        **staff.model_dump(), csrf_token=auth.csrf(request.cookies[COOKIE])
    )


@router.post("/logout", status_code=204)
def logout(
    request: Request, response: Response, staff: Current, engine: Database
) -> None:
    auth.revoke(engine, request.cookies[COOKIE])
    response.delete_cookie(
        COOKIE, path="/", secure=True, httponly=True, samesite="strict"
    )
