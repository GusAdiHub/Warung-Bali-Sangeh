import secrets

from fastapi import Depends, FastAPI
from httpx import ASGITransport, AsyncClient
import psycopg
import pytest

from app import auth
from app.auth_routes import COOKIE, require, router
from app.main import app

ORIGIN = "https://test.invalid"
LOGIN = "/api/v1/auth/login"
ME = "/api/v1/auth/me"
LOGOUT = "/api/v1/auth/logout"


def client(target: FastAPI = app) -> AsyncClient:
    return AsyncClient(
        transport=ASGITransport(app=target), base_url=ORIGIN, headers={"Origin": ORIGIN}
    )


@pytest.mark.anyio
async def test_session(
    password: str, staff_db: psycopg.Connection[tuple[object, ...]]
) -> None:
    async with client() as api:
        assert (await api.get(ME)).status_code == 401
        assert (await api.post(LOGOUT)).status_code == 401
        data = {"username": "dummy_cashier", "password": password}
        assert (
            await api.post(
                LOGIN, json=data, headers={"Origin": "https://other.invalid"}
            )
        ).status_code == 403
        response = await api.post(LOGIN, json=data)
        assert response.status_code == 200
        assert response.headers["cache-control"] == "no-store"
        assert response.headers["x-request-id"]
        cookie = response.headers["set-cookie"].lower()
        for flag in ("secure", "httponly", "samesite=strict", "path=/"):
            assert flag in cookie
        token = api.cookies[COOKIE]
        assert token not in response.text and password not in response.text
        assert staff_db.execute("SELECT token_hash FROM sessions").fetchall() == [
            (auth.digest(token),)
        ]
        profile = response.json()
        assert set(profile) == {"id", "role", "display_name", "csrf_token"}
        assert profile["role"] == "cashier"
        assert (await api.get(ME, params={"user_id": "dummy_owner"})).json() == profile
        assert (await api.post(LOGOUT)).status_code == 403
        headers = {"X-CSRF-Token": profile["csrf_token"]}
        assert (
            await api.post(
                LOGOUT, headers={**headers, "Origin": "https://other.invalid"}
            )
        ).status_code == 403
        assert (await api.post(LOGOUT, headers=headers)).status_code == 204
        assert COOKIE not in api.cookies
        assert staff_db.execute(
            "SELECT revoked_at IS NOT NULL FROM sessions"
        ).fetchall() == [(True,)]
        assert (await api.get(ME)).status_code == 401


@pytest.mark.anyio
async def test_errors_and_limit(password: str) -> None:
    async with client() as api:
        data = {"username": "dummy_owner", "password": password}
        invalid = await api.post(LOGIN, json={**data, "role": "owner"})
        assert invalid.status_code == 422 and password not in invalid.text
        unknown = await api.post(LOGIN, json={**data, "username": "tidak_ada"})
        wrong = await api.post(LOGIN, json={**data, "password": "dummy"})
        assert wrong.status_code == unknown.status_code == 401
        assert wrong.json() == unknown.json()
        for _ in range(4):
            auth.check_limit(auth.database(), "dummy_owner", "test")
        limited = await api.post(LOGIN, json=data)
        assert limited.status_code == 429 and limited.headers["retry-after"] == "60"


@pytest.mark.anyio
async def test_expiry_and_access_changes(
    password: str, staff_db: psycopg.Connection[tuple[object, ...]]
) -> None:
    async with client() as api:
        data = {"username": "dummy_cashier", "password": password}
        assert (await api.post(LOGIN, json=data)).status_code == 200
        staff_db.execute("""UPDATE sessions SET created_at=now()-interval '1 day',
                              expires_at=now()-interval '1 minute'""")
        assert (await api.get(ME)).status_code == 401
        assert (await api.post(LOGIN, json=data)).status_code == 200
        staff_db.execute("UPDATE users SET role='owner' WHERE username='dummy_cashier'")
        assert (await api.get(ME)).status_code == 401
        assert (await api.post(LOGIN, json=data)).status_code == 200
        staff_db.execute("UPDATE users SET active=false")
        assert (await api.get(ME)).status_code == 401
        assert (await api.post(LOGIN, json=data)).status_code == 401


@pytest.mark.anyio
async def test_permissions(password: str) -> None:
    # Rute khusus untuk memeriksa setiap izin, termasuk izin kelola akun.
    target = FastAPI()
    target.include_router(router)
    for permission in auth.Permission:
        target.add_api_route(
            "/" + permission.value,
            lambda: {"ok": True},
            methods=["POST"],
            dependencies=[Depends(require(permission))],
        )
    async with client(target) as api:
        for permission in auth.Permission:
            assert (await api.post("/" + permission.value)).status_code == 401
        for role in ["cashier", "owner"]:
            info = await api.post(
                LOGIN, json={"username": "dummy_" + role, "password": password}
            )
            headers = {"X-CSRF-Token": info.json()["csrf_token"]}
            for permission in auth.Permission:
                allowed = role == "owner" or permission.value in {
                    "orders",
                    "schedule",
                    "record_payment",
                    "record_redemption",
                }
                response = await api.post("/" + permission.value, headers=headers)
                assert response.status_code == (200 if allowed else 403)
        assert (await api.post("/cms")).status_code == 403


def test_first_owner(postgres: str, monkeypatch: pytest.MonkeyPatch) -> None:
    from app import init_owner

    with pytest.raises(SystemExit, match="Hanya tersedia"):
        init_owner.main()
    with psycopg.connect(postgres, autocommit=True) as admin:
        admin.execute("CREATE DATABASE wbs_dev TEMPLATE wbs_test")
    monkeypatch.setenv("APP_ENV", "development")
    monkeypatch.setenv("PGDATABASE", "wbs_dev")
    password = secrets.token_urlsafe()
    monkeypatch.setattr("builtins.input", lambda _: "pemilik_contoh")
    monkeypatch.setattr(init_owner, "getpass", lambda _: password)
    init_owner.main()
    with pytest.raises(SystemExit, match="sudah ada"):
        init_owner.main()
    with psycopg.connect(postgres, dbname="wbs_dev") as db:
        row = db.execute(
            "SELECT password_hash FROM users WHERE active AND role='owner'"
        ).fetchone()
        assert (
            row
            and row[0].startswith("$argon2id$")
            and auth.hasher.verify(row[0], password)
        )
