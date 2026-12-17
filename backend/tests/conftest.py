from collections.abc import Iterator
import secrets

import psycopg
import pytest

from app import auth
from tests.cluster import temporary_db

ORIGIN = "https://test.invalid"


@pytest.fixture(scope="session")
def postgres() -> Iterator[str]:
    with temporary_db() as dsn:
        yield dsn


@pytest.fixture
def db(postgres: str) -> Iterator[psycopg.Connection[tuple[object, ...]]]:
    with psycopg.connect(postgres) as conn:
        with conn.transaction(force_rollback=True):
            yield conn


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.fixture
def staff_db(
    postgres: str, monkeypatch: pytest.MonkeyPatch
) -> Iterator[psycopg.Connection[tuple[object, ...]]]:
    # Koneksi aplikasi melakukan commit, gunakan salinan tersendiri tiap tes.
    name = "auth_" + secrets.token_hex(6)
    with psycopg.connect(postgres, autocommit=True) as admin:
        admin.execute(
            psycopg.sql.SQL("CREATE DATABASE {} TEMPLATE wbs_test").format(
                psycopg.sql.Identifier(name)
            )
        )
    monkeypatch.setenv("APP_ORIGIN", ORIGIN)
    monkeypatch.setenv("PGDATABASE", name)
    auth.database.cache_clear()
    try:
        with psycopg.connect(postgres, dbname=name, autocommit=True) as db:
            yield db
    finally:
        auth.database().dispose()
        auth.database.cache_clear()


@pytest.fixture
def password(staff_db: psycopg.Connection[tuple[object, ...]]) -> str:
    password = secrets.token_urlsafe()
    staff_db.execute(
        "UPDATE users SET password_hash=%s, active=true", (auth.hasher.hash(password),)
    )
    return password
